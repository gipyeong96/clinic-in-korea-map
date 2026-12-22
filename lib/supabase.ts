import {CLINIC_LIST_SELECT} from './clinic-list-select';
import { createClient } from '@supabase/supabase-js';
import { searchTerms } from './search';
import { regionAddresses, addressFilter, scopedLocationIds, extractRegion } from './regions';
import { stationForSlug } from './stations';
import {unifiedClinicRecord} from './site';
import {additionalGoldmanClinic,GOLDMAN_ENGLISH_URL} from './goldman';
import {partnerFirstPage} from './partner-query';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://lgbiyvqwurtlqsfsdnyy.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_gw_11u4mkJiC-NvZPxUbOw_7AnTbO7s';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const mockClinics: any[] = [
  {
    id: "goldman-gangnam",
    name_ko: "골드만비뇨의학과의원 강남점",
    name_en: "Goldman Urology Clinic Gangnam",
    name_mn: "Голдман Бөөр, Шээсний замын эмнэлэг Гангнам салбар",
    category: { slug: "urology", name_en: "Urology", name_mn: "Бөөрний булчирхай" },
    location: { slug: "gangnam", name_en: "Gangnam", name_mn: "Гангнам" },
    telephone: "02-556-7533",
    address_ko: "서울 서초구 서운로 12, 2층",
    address_en: "2F, 12, Seoun-ro, Seocho-gu, Seoul, Republic of Korea",
    address_mn: "БНСУ, Сөүл хот, Сочо-гү, Соүн-ру 12, 2 давхар",
    latitude: 37.485053,
    longitude: 127.029858,
    is_premium: true,
    premium_data: {
      slogan_en: "Over 25 years of experience, 2 million+ clinical cases. Trusted Urology.",
      slogan_mn: "25 гаруй жилийн туршлага, 2 сая гаруй клиник тохиолдол. Итгэлт бөөр шээсний замын эмнэлэг.",
      website: "https://www.gold-man.com",
      map_link: "https://maps.app.goo.gl/DugsPrz3a82QxBw36",
      booking_link: "https://www.gold-man.com",
      languages: ["Korean", "English", "Mongolian", "Chinese"],
      doctors: [
        { name_en: "Dr. Jo Chang-geun", role_en: "Representative Director / Urology specialist" },
        { name_en: "Dr. Ryu Kyeong-ho", role_en: "Director / Urology specialist" }
      ],
      specialties: [
        "Prostate diseases (BPH, Prostatitis)",
        "STD & Sexual Health",
        "Urinary tract stones (24h emergency lithotripsy)",
        "Da Vinci SP Robot Surgery"
      ]
    },
    opening_hours: {
      weekday: "09:00 - 18:00",
      saturday: "09:00 - 16:00",
      sunday: "Closed"
    }
  },
  {
    id: "goldman-seoulyeok",
    name_ko: "골드만비뇨의학과의원 서울역점",
    name_en: "Goldman Urology Clinic Seoul Station",
    name_mn: "Голдман Бөөр, Шээсний замын эмнэлэг Сөүл өртөө салбар",
    category: { slug: "urology", name_en: "Urology", name_mn: "Бөөрний булчирхай" },
    location: { slug: "seoul-station", name_en: "Seoul Station", name_mn: "Сөүл өртөө" },
    telephone: "02-773-7522",
    address_ko: "서울 중구 세종대로 23",
    address_en: "23, Sejong-daero, Jung-gu, Seoul, Republic of Korea",
    address_mn: "БНСУ, Сөүл хот, Жүн-гү, Сэжон-дэро 23",
    latitude: 37.55909,
    longitude: 126.973844,
    is_premium: true,
    premium_data: {
      slogan_en: "Easy access right next to Seoul Station. Multi-language friendly urological care.",
      slogan_mn: "Сөүл өртөөний хажууд хялбар байршил. Олон хэлээр бөөр шээсний замын тусламж үйлчилгээ.",
      website: "https://www.gold-man.com",
      map_link: "https://maps.app.goo.gl/cdqDgDGurZEqX5EA8",
      booking_link: "https://www.gold-man.com",
      languages: ["Korean", "English", "Japanese"],
      doctors: [
        { name_en: "Dr. Min Seung-gi", role_en: "Director / Urology specialist" }
      ],
      specialties: [
        "Prostate BPH (Holep, Rezum, Aquablation)",
        "Female Urology",
        "STD & Premature Ejaculation"
      ]
    },
    opening_hours: {
      weekday: "09:00 - 18:00",
      saturday: "09:00 - 16:00",
      sunday: "Closed"
    }
  },
  {
    id: "goldman-incheon",
    name_ko: "골드만비뇨의학과의원 인천점",
    name_en: "Goldman Urology Clinic Incheon",
    name_mn: "Голдман Бөөр, Шээсний замын эмнэлэг Инчон салбар",
    category: { slug: "urology", name_en: "Urology", name_mn: "Бөөрний булчирхай" },
    location: { slug: "incheon", name_en: "Incheon", name_mn: "Инчон" },
    telephone: "032-221-1911",
    address_ko: "인천 남동구 예술로 138",
    address_en: "138, Yesul-ro, Namdong-gu, Incheon, Republic of Korea",
    address_mn: "БНСУ, Инчон хот, Намдун-гү, Есүл-ру 138",
    latitude: 37.446241,
    longitude: 126.701006,
    is_premium: true,
    premium_data: {
      slogan_en: "Highest standard urology in Incheon area. Rapid response care.",
      slogan_mn: "Инчон бүсийн хамгийн өндөр стандартын бөөр шээсний замын эмнэлэг.",
      website: "https://www.gold-man.com",
      map_link: "https://maps.app.goo.gl/py7jE2dCYFE2sVLF7",
      booking_link: "https://www.gold-man.com",
      languages: ["Korean", "English"],
      doctors: [
        { name_en: "Dr. Kim Tae-heon", role_en: "Director / Urology specialist" }
      ],
      specialties: [
        "Urethritis & UTI",
        "Urinary Stones",
        "Male Infertility"
      ]
    },
    opening_hours: {
      weekday: "09:00 - 18:00",
      saturday: "09:00 - 16:00",
      sunday: "Closed"
    }
  }
];

export async function getClinics(params?: { categorySlug?: string, locationSlug?: string, limit?: number, query?: string, specialist?: boolean, registered?: boolean, radius?: number, offset?: number }) {
  if(!params?.locationSlug||params.locationSlug==='all'){
    const region=extractRegion(params?.query||'');
    if(region)params={...params,locationSlug:region.slug,query:region.query};
  }
  if (params?.query?.trim() && searchTerms(params.query).length === 0) return [];
  const station = stationForSlug(params?.locationSlug || '');
  if (station) {
    const { data, error } = await supabase.rpc(params?.registered?'nearby_registered_clinics_page':params?.offset!==undefined?'nearby_clinics_page':'nearby_clinics', {
      station_ids: station.stations.map(s => s.id), radius_m: params?.radius || 1000,
      category_slug: params?.categorySlug || 'all', search_query: searchTerms(params?.query || '').join(' '),
      specialist_only: params?.specialist || false, result_limit: params?.limit || 100,
      ...(params?.offset!==undefined||params?.registered?{result_offset:params?.offset||0}:{}),
    }).abortSignal(AbortSignal.timeout(8_000));
    if (error) throw new Error('Unable to load clinics near this station');
    return (data || []).map((clinic: any) => ({ ...clinic, station_name: station.name_en }));
  }
  let locationIds: number[] = [];
  
  const addressPrefixes = regionAddresses[params?.locationSlug || ''];
  if (params?.locationSlug && params.locationSlug !== 'all' && !addressPrefixes) {
    locationIds = await scopedLocationIds(supabase,params.locationSlug);
    if(!locationIds.length)return [];
  }

  const build=()=>{
  let query = supabase.from('clinics').select(CLINIC_LIST_SELECT);
  
  if (params?.categorySlug && params.categorySlug !== 'all') {
    query = query.contains('departments', JSON.stringify([{slug:params.categorySlug}]));
  }
  
  if (addressPrefixes) {
    query = query.or(addressFilter(addressPrefixes));
  } else if (locationIds.length > 0) {
    query = query.in('location_id', locationIds);
  }
  
  // Restrict the text to literal search terms; never pass PostgREST operators from input.
  const terms = searchTerms(params?.query || '');
  for (const term of terms) {
    query = query.or(`name_en.ilike.%${term}%,name_ko.ilike.%${term}%,address_en.ilike.%${term}%,address_ko.ilike.%${term}%`);
  }
  if (params?.specialist) {
    query = params.categorySlug && params.categorySlug !== 'all'
      ? query.contains('specialist_slugs', [params.categorySlug])
      : query.eq('has_specialist', true).not('department_source','is',null);
  }

  if(params?.registered){
    query=query.contains('foreign_patient_registration',{status:'listed'}).filter('foreign_patient_registration->>source_date','match','^[0-9]{4}-[0-9]{2}-[0-9]{2}$');
  }

  return query;
  };
  return partnerFirstPage(build,{offset:params?.offset,limit:params?.limit});
}

export async function getClinicById(id: string, options:{throwOnError?:boolean; detailPage?:boolean}={}) {
  const clinicQuery = () => options.detailPage
    ? supabase.from('clinics').select('id, hira_code, name_en, name_ko, address_ko, address_en, telephone, latitude, longitude, is_premium, has_specialist, public_equipment, premium_data, departments, department_source, foreign_patient_registration, categories(name_en, slug), locations(name_en, slug)')
    : supabase.from('clinics').select('*, categories(*), locations(*)');
  // Public ISR retries on a later visit, so bound each upstream attempt here.
  const readSingle = (query: ReturnType<typeof clinicQuery>) => {
    if (options.detailPage) {
      return query.retry(false).abortSignal(AbortSignal.timeout(8_000)).maybeSingle();
    }
    return query.single();
  };
  const checkReadError = (error: { code: string } | null, status: number) => {
    if (!error || !options.throwOnError) return;
    if (!options.detailPage && error.code === 'PGRST116') return;
    const code = /^(?:[A-Z0-9]{5}|PGRST[0-9]{3})$/.test(error.code) ? error.code : 'unavailable';
    throw new Error(`Unable to refresh clinic profile (status=${status}, code=${code})`);
  };
  const record=unifiedClinicRecord(id);
  if(record){
    const fallback=mockClinics.find(c=>c.id===record.id)||additionalGoldmanClinic(record.id);
    const {data,error,status}=await readSingle(clinicQuery().eq('hira_code',record.hira));
    checkReadError(error, status);
    // Public evidence stays attached to its original source. Branch contact and
    // visit details come from the verified English branch directory.
    return {...fallback,...data,id:record.id,hira_code:record.hira,name_en:fallback.name_en,name_ko:fallback.name_ko,
      telephone:fallback.telephone,address_ko:fallback.address_ko,address_en:fallback.address_en,
      categories:data?.categories||fallback.category||fallback.categories,
      locations:data?.locations||fallback.location,is_premium:true,
      premium_data:{...fallback.premium_data,...data?.premium_data,website:GOLDMAN_ENGLISH_URL}};
  }
  // Check mock clinics first for custom slugs
  const mockMatch = mockClinics.find(c => c.id === id);
  if (mockMatch) return { ...mockMatch, categories: mockMatch.category, locations: mockMatch.location };

  let query = clinicQuery();
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (isUUID) {
    query = query.eq('id', id);
  } else {
    query = query.eq('hira_code', id);
  }
  const { data, error, status } = await readSingle(query);
  if (error) {
    // ISR must retain the last good page on outages, never replace it with 404.
    checkReadError(error, status);
    console.error('Supabase getClinicById error:', error);
    return null;
  }
  return data;
}
