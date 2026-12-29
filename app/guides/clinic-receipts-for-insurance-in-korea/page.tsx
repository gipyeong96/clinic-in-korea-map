import Link from 'next/link';
import CareGuideArticle from '@/components/CareGuideArticle';
import {SITE_URL} from '@/lib/site';

const slug = 'clinic-receipts-for-insurance-in-korea';
const title = 'How to ask for a clinic receipt in Korea for an insurance claim';
const intro = 'Ask your insurer which documents it accepts, then request a clinic receipt and an itemized bill if needed. Confirm the language, format and collection options before you leave.';

export const metadata = {
  title: `${title} | Korea Clinic Map`,
  description: intro,
  alternates: {canonical: `${SITE_URL}/guides/${slug}`},
};

const sources = [
  {
    name: 'Seoul National University Hospital: document issuance',
    url: 'https://snuh.org/global/en/patients/EN02005.do',
    scope: 'Shows how one hospital handles outpatient receipts, itemized bills and requests for medical certificates.',
  },
  {
    name: 'Seoul National University Hospital: international patient FAQ',
    url: 'https://snuh.org/global/en/about/faqList.do?cate_cd=62',
    scope: 'Gives an example of an English itemized receipt request and explains that hospital’s direct billing arrangements.',
  },
  {
    name: 'Health Insurance Review & Assessment Service: itemized billing form (Korean)',
    url: 'https://www.hira.or.kr/bbsDummy.do?brdBltNo=47094&brdScnBltNo=4&pgmid=HIRAA010006011100',
    scope: 'Reference for the Korean names of the receipt and itemized billing statement.',
  },
];

export default function Guide() {
  return (
    <CareGuideArticle slug={slug} title={title} intro={intro} updated="2026-12-22" published={null} sources={sources}>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Before your visit, ask your insurer what to collect</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Do I pay the clinic and submit a claim myself, or can you arrange direct billing with this branch?</li>
          <li>Do you need prior approval, a clinic receipt, an itemized bill or your own form completed by the clinic?</li>
          <li>Can I submit Korean documents or scans? Do you need English documents, originals or a separate pharmacy receipt? When is the claim due?</li>
        </ul>
        <p>Share the insurer’s document list with the clinic. Ask what the clinic can issue, which desk handles each request and whether there is a fee. If a clinician must sign a form or write a certificate, ask about it during the appointment.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">At checkout, ask for the right documents</h2>
        <dl className="space-y-3">
          <div>
            <dt className="font-semibold">Clinic bill and receipt <span lang="ko">(진료비 계산서·영수증)</span></dt>
            <dd>Ask for the clinic’s own receipt showing the visit and payment details. If you get a card slip, ask for the clinic receipt as well.</dd>
          </div>
          <div>
            <dt className="font-semibold">Itemized bill <span lang="ko">(진료비 세부산정내역서)</span></dt>
            <dd>Ask for a breakdown of the individual charges if your insurer requests it.</dd>
          </div>
        </dl>
        <div className="rounded-lg border p-4 space-y-2">
          <h3 className="font-semibold">A request you can show at the desk</h3>
          <p>Could I have the clinic receipt and an itemized bill for today’s visit? I need them for an insurance claim. Are English versions available?</p>
          <p lang="ko">보험 청구용으로 오늘 진료비 영수증과 진료비 세부산정내역서를 받을 수 있을까요? 영문 발급이 가능한가요?</p>
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Check the details before you leave</h2>
        <p>Check the spelling of your name, the branch name, the visit date and the amount you paid. Compare the documents with your insurer’s list. If the insurer asks for a separate pharmacy receipt, ask at the pharmacy when you pay.</p>
        <p>If a document will be ready after you leave Korea, ask which office to contact, whether it can send a secure copy and what identification it will need. Use your insurer’s approved submission channel for documents with personal or medical information.</p>
        <p>For booking, directions and what to bring, see the <Link href="/guides/before-visiting-a-clinic-in-korea" className="underline">clinic visit checklist</Link>.</p>
      </section>
    </CareGuideArticle>
  );
}
