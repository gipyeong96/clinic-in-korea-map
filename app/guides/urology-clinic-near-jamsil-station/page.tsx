import Link from 'next/link';
import CareGuideArticle from '@/components/CareGuideArticle';
import {SITE_URL} from '@/lib/site';

const slug = 'urology-clinic-near-jamsil-station';
const title = 'How to find a urology clinic near Jamsil Station';
const intro = 'Start from Jamsil Station or browse Jamsil-dong, then confirm the branch, appointment and language arrangements before you leave.';

export const metadata = {
  title: `${title} | Korea Clinic Map`,
  description: intro,
  alternates: {canonical: `${SITE_URL}/guides/${slug}`},
};

export default function Guide() {
  return (
    <CareGuideArticle slug={slug} title={title} intro={intro} updated="2026-12-15" sources={[
      {name: 'HIRA hospital information dataset', url: 'https://www.data.go.kr/data/15001698/openapi.do', scope: 'Directory information, including institution-reported departments.'},
      {name: 'Medical Korea accredited hospitals', url: 'https://www.medicalkorea.or.kr/en/kahfAccreditedHospitals', scope: 'Examples of interpretation services reported by individual institutions.'},
    ]}>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Choose where you want to search</h2>
        <p>If you are arriving by subway, <Link className="underline" href="/clinics/urology/jamsil-station">start near Jamsil Station</Link>. Start with 1 km and adjust the radius if you need more options. Distances are measured in a straight line. Open directions to check the actual walk and station exit.</p>
        <p>If you already have an address in Jamsil-dong, <Link className="underline" href="/clinics/urology/jamsil">browse Jamsil-dong</Link>. The station radius can extend into neighbouring areas, so the two lists may differ.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Confirm the branch before you set off</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Open the clinic profile and check its Korean address and phone number.</li>
          <li>Ask whether that branch can see you for your concern, whether you need an appointment and when to arrive.</li>
          <li>Confirm whether the consultation and follow-up can be handled in English, and whether interpretation needs to be arranged in advance.</li>
        </ul>
        <p>Use the <Link className="underline" href="/guides/before-visiting-a-clinic-in-korea">copyable booking message and visit checklist</Link> when you contact the branch.</p>
      </section>
    </CareGuideArticle>
  );
}
