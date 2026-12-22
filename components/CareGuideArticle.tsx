import Link from 'next/link';
import {SITE_URL,serializeJsonLd} from '@/lib/site';
import {guideUpdated} from '@/lib/care-guides';
export default function CareGuideArticle({slug,title,intro,sources,children,updated=guideUpdated,published=updated}:{slug:string;title:string;intro:string;sources:{name:string;url:string;scope:string}[];children:React.ReactNode;updated?:string;published?:string|null}){
 const displayDate=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${updated}T00:00:00Z`));
 return <article className="max-w-3xl mx-auto px-4 py-8 space-y-6 break-words">
  <Link href="/guides" className="inline-flex min-h-11 items-center underline">← Care guides</Link>
  <header className="space-y-3"><h1 className="text-3xl font-bold">{title}</h1><p className="text-sm text-slate-500">Clinic in Korea editorial team · Updated {displayDate} · Patient navigation guide; not medically reviewed.</p><p className="text-lg">{intro}</p></header>
  {children}
  <footer className="border-t pt-5 text-sm space-y-3 text-slate-600"><h2 className="font-bold text-lg">Sources and scope</h2><ul className="list-disc pl-5 space-y-2">{sources.map(s=><li key={s.url}><a href={s.url} className="underline" target="_blank" rel="noopener noreferrer">{s.name}</a> — {s.scope}</li>)}</ul><p>Sources checked {displayDate}. The checklist questions are editorial guidance, not universal clinic requirements. Confirm arrangements with the branch you plan to visit.</p><p>Clinic in Korea has a consulting relationship with Goldman Urology Clinic. This guide does not rank clinics or recommend a treatment.</p></footer>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd({'@context':'https://schema.org','@type':'Article',headline:title,description:intro,datePublished:published??undefined,dateModified:updated,author:{'@type':'Organization',name:'Clinic in Korea editorial team'},mainEntityOfPage:`${SITE_URL}/guides/${slug}`})}}/>
 </article>;
}
