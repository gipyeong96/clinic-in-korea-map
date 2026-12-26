import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { validateInquiryInput } from '@/lib/feedback';

export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'no-store, private' };

export async function POST(request: Request) {
  try {
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > 8192) {
      return NextResponse.json(
        { error: 'Request payload is too large.' },
        { status: 400, headers }
      );
    }

    const body = await request.json();
    const parsed = validateInquiryInput(body);

    if ('spam' in parsed && parsed.spam) {
      return NextResponse.json({ ok: true }, { status: 200, headers });
    }
    if (!('ok' in parsed) || !parsed.ok) {
      return NextResponse.json(
        { error: ('error' in parsed && parsed.error) || 'Invalid request.' },
        { status: 400, headers }
      );
    }

    const row = {
      ...parsed.data,
      source: 'web_form',
      status: 'new',
      marketing_consent_at: parsed.data.marketing_consent
        ? new Date().toISOString()
        : null,
    };

    // Public anon role is INSERT-only under RLS; do not chain .select().
    const { error } = await supabase.from('clinic_inquiries').insert(row);
    if (error) {
      return NextResponse.json(
        {
          error:
            'Unable to save your request right now. Please use the direct email option below.',
        },
        { status: 503, headers }
      );
    }

    return NextResponse.json({ ok: true }, { status: 201, headers });
  } catch {
    return NextResponse.json(
      { error: 'Unable to read your request. Please check your entries and try again.' },
      { status: 400, headers }
    );
  }
}
