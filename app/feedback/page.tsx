import Link from 'next/link';
import FeedbackForm from '@/components/FeedbackForm';
import { SITE_URL, clinicPath } from '@/lib/site';
import { getClinicById } from '@/lib/supabase';
import { additionalGoldmanClinic } from '@/lib/goldman';
import { clinicName } from '@/lib/clinic-contact';

export const metadata = {
  title: 'Clinic correction, missing listing & inquiries | Korea Clinic Map',
  alternates: { canonical: `${SITE_URL}/feedback` },
};

function cleanParam(value: string | string[] | undefined, maxLen: number): string {
  if (typeof value !== 'string') return '';
  if (value.length > maxLen || /[\u0000-\u001f\u007f]/.test(value)) return '';
  return value.trim();
}

export default async function FeedbackPage({
  searchParams = {},
}: {
  searchParams?: {
    type?: string | string[];
    clinic?: string | string[];
    department?: string | string[];
    area?: string | string[];
    url?: string | string[];
  };
}) {
  const id = cleanParam(searchParams.clinic, 400);
  const initialDepartment = cleanParam(searchParams.department, 80);
  const initialArea = cleanParam(searchParams.area, 200);
  const paramUrl = cleanParam(searchParams.url, 1000);
  const initialType = cleanParam(searchParams.type, 40) || 'correction';

  let clinic = null;
  if (id) {
    try {
      clinic = additionalGoldmanClinic(id) || (await getClinicById(id));
    } catch {}
  }

  const name = clinic ? clinicName(clinic) : '';
  const url = clinic
    ? `${SITE_URL}${clinicPath(clinic)}`
    : paramUrl && (paramUrl.startsWith('https://') || paramUrl.startsWith('http://'))
    ? paramUrl
    : '';

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-5">
      <Link href="/" className="min-h-11 inline-flex items-center underline">
        ← Back to clinic search
      </Link>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">
          Clinic Updates &amp; Inquiries
        </h1>
        <p className="text-sm font-medium text-slate-500">
          병원 정보 수정 · 미노출 문의 · 해외환자 유치 및 제휴 안내
        </p>
        <p className="text-slate-600 text-sm">
          Report an incorrect name, address, or phone number, ask why a clinic does not appear on a region/department list, or request international patient partnership details.
        </p>
      </div>
      {id && !clinic && (
        <p role="status" className="text-sm text-slate-600 rounded-lg border border-slate-200 bg-slate-50 p-3">
          Clinic details could not be loaded automatically. Please enter the clinic name and page link below.
        </p>
      )}
      <FeedbackForm
        key={`${initialType}-${id}-${initialDepartment}-${initialArea}`}
        initialType={initialType}
        initialClinicId={clinic ? String(clinic.hira_code || clinic.id) : id}
        initialName={name}
        initialUrl={url}
        initialDepartment={initialDepartment}
        initialArea={initialArea}
      />
    </div>
  );
}
