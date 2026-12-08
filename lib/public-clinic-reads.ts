import {cache} from 'react';
import {unstable_cache} from 'next/cache';
import {getClinics,getClinicById} from './supabase';
import {urologyAreas} from './urology-discovery';
import {PAGE_SIZE} from './pagination';

class ClinicProfileMissing extends Error {}

const pilotProfileIds = new Set(['goldman-gangnam', 'goldman-seoulyeok']);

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

// Only finite, public, unfiltered first-page comparisons use a shared data cache.
// Search terms, filters, later pages and GPS never enter it. Failures throw rather
// than becoming cached empty lists. A failed refresh retains the last good data.
const publicList=unstable_cache(async(location:string)=>getClinics({
 categorySlug:'urology',locationSlug:location,query:'',specialist:false,
 registered:false,limit:PAGE_SIZE+1,offset:0,radius:1000,
}),['public-urology-list-v2-partner-first'],{revalidate:60});
const pending=new Map<string,Promise<any[]>>();
function sharedPublicList(location:string){
 const existing=pending.get(location);if(existing)return existing;
 const read=publicList(location).finally(()=>pending.delete(location));
 pending.set(location,read);return read;
}
const forRequest=cache(async(key:string)=>{
 const [categorySlug,locationSlug,query,specialist,registered,limit,offset,radius]=JSON.parse(key);
 if(categorySlug==='urology'&&Object.hasOwn(urologyAreas,locationSlug)&&!query&&!specialist&&!registered&&limit===PAGE_SIZE+1&&offset===0&&radius===1000){
  return sharedPublicList(locationSlug);
 }
 return getClinics({categorySlug,locationSlug,query,specialist,registered,limit,offset,radius});
});
export function getClinicListForPage(options:NonNullable<Parameters<typeof getClinics>[0]>){
 // Primitive key also coalesces callers that construct equivalent option objects.
 return forRequest(JSON.stringify([options.categorySlug||'all',options.locationSlug||'all',
  options.query||'',!!options.specialist,!!options.registered,options.limit||100,
  options.offset||0,options.radius||1000]));
}
