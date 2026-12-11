import {cache} from 'react';
import {unstable_cache} from 'next/cache';
import {getClinics,getClinicById} from './supabase';
import {urologyAreas} from './urology-discovery';
import {PAGE_SIZE} from './pagination';

class ClinicProfileMissing extends Error {}

const pilotProfileIds = new Set([
  'goldman-gangnam',
  'goldman-seoulyeok',
  'JDU4MTI3MSM1MSMkMiMkMCMkMDAkNDgxOTYxIzQxIyQxIyQ3IyQwMyQyNjE0ODEjODEjJDEjJDYjJDgz',
  'JDQ4MTYyMiM1MSMkMSMkMCMkODkkMzgxMzUxIzExIyQxIyQ3IyQ2MiQzNjE0ODEjNjEjJDEjJDQjJDgz',
  'JDQ4MTYyMiM1MSMkMSMkMCMkODkkMzgxMzUxIzExIyQxIyQzIyQ4OSQyNjEyMjIjNDEjJDEjJDgjJDgz',
  'JDQ4MTYyMiM1MSMkMSMkMCMkODkkMzgxMzUxIzExIyQyIyQzIyQwMCQzNjE4MzIjNjEjJDEjJDgjJDgz',
  'JDQ4MTYyMiM1MSMkMSMkOCMkODkkMzgxMzUxIzExIyQxIyQzIyQ4OSQzNjE4MzIjODEjJDEjJDYjJDgz',
  'JDQ4MTAxMiM1MSMkMSMkMCMkMTMkMzgxMTkxIzExIyQxIyQzIyQ3MiQyNjE0ODEjODEjJDEjJDIjJDgz',
  'JDQ4MTAxMiM1MSMkMSMkMCMkMTMkMzgxNzAyIzQxIyQxIyQ3IyQ5OSQzNjE0ODEjODEjJDEjJDYjJDgz',
  'JDQ4MTAxMiM1MSMkMSMkMCMkMTMkMzgxNzAyIzUxIyQxIyQxIyQ5OSQyNjE4MzIjNzEjJDEjJDgjJDgz',
  'JDQ4MTAxMiM1MSMkMSMkMCMkMTMkNDgxMzUxIzMxIyQxIyQzIyQ5OSQyNjE0ODEjODEjJDEjJDYjJDgz',
  'JDQ4MTAxMiM1MSMkMSMkMCMkMTMkNDgxOTYxIzExIyQxIyQ3IyQ4MiQyNjE0ODEjODEjJDEjJDIjJDgz',
]);

async function loadClinicProfile(id: string) {
  const clinic = await getClinicById(id, { throwOnError: true, detailPage: true });
  if (!clinic) throw new ClinicProfileMissing();
  return clinic;
}

const readStandardProfile = unstable_cache(loadClinicProfile, ['public-clinic-detail-v1'], {
  revalidate: 6 * 60 * 60,
  tags: ['public-clinic-detail'],
});

function readPublicClinicProfile(id: string) {
  if (!pilotProfileIds.has(id)) return readStandardProfile(id);

  return unstable_cache(loadClinicProfile, ['public-clinic-detail-pilot-v1'], {
    revalidate: 24 * 60 * 60,
    tags: [`public-clinic-detail:${id}`],
  })(id);
}

const pendingProfiles = new Map<string, ReturnType<typeof readPublicClinicProfile>>();

function sharedPublicClinicProfile(id: string) {
  const pending = pendingProfiles.get(id);
  if (pending) return pending;

  // Concurrent cold renders can miss the shared cache before the first read finishes.
  const read = readPublicClinicProfile(id).finally(() => pendingProfiles.delete(id));
  pendingProfiles.set(id, read);
  return read;
}

export const getClinicByIdForPage = cache(async (id: string) => {
  try {
    return await sharedPublicClinicProfile(id);
  } catch (error) {
    if (error instanceof ClinicProfileMissing) return null;
    throw error;
  }
});

// Cache only public first pages. Search terms, filters and GPS bypass this cache.
const stationCacheLocations = new Set(['gangnam-station', 'jamsil-station']);
const publicList=unstable_cache(async(locationSlug:string,categorySlug:string)=>getClinics({
 locationSlug,categorySlug,query:'',specialist:false,registered:false,
 limit:PAGE_SIZE+1,offset:0,radius:1000,
}),['public-clinic-list-v3-partner-first'],{revalidate:60});
const pending=new Map<string,Promise<any[]>>();
function sharedPublicList(location:string,category:string){
 const key=JSON.stringify([location,category]);
 const existing=pending.get(key);if(existing)return existing;
 const read=publicList(location,category).finally(()=>pending.delete(key));
 pending.set(key,read);return read;
}
const forRequest=cache(async(key:string)=>{
 const [categorySlug,locationSlug,query,specialist,registered,limit,offset,radius]=JSON.parse(key);
 const urologyArea=categorySlug==='urology'&&Object.hasOwn(urologyAreas,locationSlug);
 const stationPilot=stationCacheLocations.has(locationSlug)&&(categorySlug==='all'||categorySlug==='urology');
 if((urologyArea||stationPilot)&&!query&&!specialist&&!registered&&limit===PAGE_SIZE+1&&offset===0&&radius===1000){
  return sharedPublicList(locationSlug,categorySlug);
 }
 return getClinics({categorySlug,locationSlug,query,specialist,registered,limit,offset,radius});
});
export function getClinicListForPage(options:NonNullable<Parameters<typeof getClinics>[0]>){
 // Primitive key also coalesces callers that construct equivalent option objects.
 return forRequest(JSON.stringify([options.categorySlug||'all',options.locationSlug||'all',
  options.query||'',!!options.specialist,!!options.registered,options.limit||100,
  options.offset||0,options.radius||1000]));
}
