'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clinicCorrectionLink, missingListingLink } from '@/lib/feedback';

export default function FeedbackLinks() {
  const pathname = usePathname() || '';
  const detailMatch = pathname.match(/^\/clinics\/detail\/([^/]+)$/);
  const listMatch = pathname.match(/^\/clinics\/([^/]+)\/([^/]+)$/);

  let id = '';
  try {
    id = detailMatch ? decodeURIComponent(detailMatch[1]) : '';
  } catch {}

  const listDept = listMatch && listMatch[1] !== 'detail' ? decodeURIComponent(listMatch[1]) : '';
  const listArea = listMatch && listMatch[1] !== 'detail' ? decodeURIComponent(listMatch[2]) : '';

  return (
    <div className="mt-2 flex flex-wrap justify-center gap-x-6 gap-y-1">
      <Link
        href={id ? clinicCorrectionLink(id) : '/feedback?type=correction'}
        prefetch={false}
        className="inline-flex min-h-11 items-center underline hover:text-white"
      >
        Report incorrect information
      </Link>
      {listDept && listArea ? (
        <Link
          href={missingListingLink(listDept, listArea)}
          prefetch={false}
          className="inline-flex min-h-11 items-center underline hover:text-white"
        >
          Clinic missing from this list?
        </Link>
      ) : (
        <Link
          href="/feedback?type=missing_listing"
          prefetch={false}
          className="inline-flex min-h-11 items-center underline hover:text-white"
        >
          Clinic missing from a list?
        </Link>
      )}
      <Link
        href="/feedback?type=suggestion"
        prefetch={false}
        className="inline-flex min-h-11 items-center underline hover:text-white"
      >
        Suggest a feature
      </Link>
    </div>
  );
}
