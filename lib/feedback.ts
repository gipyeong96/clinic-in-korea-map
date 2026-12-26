export const FEEDBACK_EMAIL = 'jowilder96@gmail.com';

export const INQUIRY_TYPES = [
  'correction',
  'missing_listing',
  'partnership',
  'suggestion',
] as const;

export type InquiryType = (typeof INQUIRY_TYPES)[number];

const INQUIRY_SUBJECTS: Record<InquiryType, string> = {
  correction: 'Incorrect clinic information',
  missing_listing: 'Clinic missing from list',
  partnership: 'International patient / premium listing inquiry',
  suggestion: 'Feature suggestion',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeInquiryType(type: string | undefined): InquiryType {
  if (type && (INQUIRY_TYPES as readonly string[]).includes(type)) {
    return type as InquiryType;
  }
  return 'suggestion';
}

export function feedbackMail(
  type: string,
  message: string,
  clinicUrl: string,
  clinicName: string = ''
) {
  const normalized = normalizeInquiryType(type);
  const topic = INQUIRY_SUBJECTS[normalized];
  const body = [
    `Topic: ${topic}`,
    clinicName.trim() ? `Clinic: ${clinicName.trim().slice(0, 200)}` : '',
    clinicUrl.trim() ? `Clinic / page URL: ${clinicUrl.trim().slice(0, 1000)}` : '',
    message.trim().slice(0, 3000),
  ]
    .filter(Boolean)
    .join('\n\n');
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
    `[Korea Clinic Map] ${topic}`
  )}&body=${encodeURIComponent(body)}`;
}

export function clinicCorrectionLink(clinicId: string) {
  return `/feedback?${new URLSearchParams({
    type: 'correction',
    clinic: clinicId,
  }).toString()}`;
}

export function missingListingLink(
  department?: string,
  area?: string,
  pageUrl?: string
) {
  const params = new URLSearchParams({ type: 'missing_listing' });
  if (department && department.trim()) params.set('department', department.trim());
  if (area && area.trim()) params.set('area', area.trim());
  if (pageUrl && pageUrl.trim()) params.set('url', pageUrl.trim());
  return `/feedback?${params.toString()}`;
}

export interface ValidatedInquiry {
  inquiry_type: InquiryType;
  clinic_id: string | null;
  clinic_name: string | null;
  page_url: string | null;
  department_slug: string | null;
  area_text: string | null;
  message: string;
  contact_name: string | null;
  contact_email: string;
  contact_phone: string | null;
  marketing_consent: boolean;
}

export type InquiryValidationResult =
  | { spam: true }
  | { ok: true; data: ValidatedInquiry }
  | { ok: false; error: string };

function cleanOptionalText(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLen);
}

export function validateInquiryInput(raw: unknown): InquiryValidationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid request payload.' };
  }
  const input = raw as Record<string, unknown>;

  if (typeof input.website_hp === 'string' && input.website_hp.trim().length > 0) {
    return { spam: true };
  }

  const rawType = typeof input.inquiry_type === 'string' ? input.inquiry_type.trim() : '';
  if (!(INQUIRY_TYPES as readonly string[]).includes(rawType)) {
    return { ok: false, error: 'Please choose a valid request type.' };
  }
  const inquiry_type = rawType as InquiryType;

  const contact_email =
    typeof input.contact_email === 'string' ? input.contact_email.trim() : '';
  if (!contact_email || contact_email.length > 254 || !EMAIL_RE.test(contact_email)) {
    return { ok: false, error: 'Please enter a valid email address for our reply.' };
  }

  const message =
    typeof input.message === 'string'
      ? input.message.replace(/\u0000/g, '').trim()
      : '';
  if (message.length < 5) {
    return { ok: false, error: 'Please enter at least 5 characters describing your request.' };
  }
  if (message.length > 3000) {
    return { ok: false, error: 'Your message must be 3,000 characters or fewer.' };
  }

  const page_url_raw = cleanOptionalText(input.page_url, 1000);
  let page_url: string | null = null;
  if (page_url_raw) {
    try {
      const parsed = new URL(page_url_raw);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { ok: false, error: 'Please enter a valid http:// or https:// page link.' };
      }
      page_url = parsed.toString().slice(0, 1000);
    } catch {
      return { ok: false, error: 'Please enter a valid http:// or https:// page link.' };
    }
  }

  return {
    ok: true,
    data: {
      inquiry_type,
      clinic_id: cleanOptionalText(input.clinic_id, 400),
      clinic_name: cleanOptionalText(input.clinic_name, 200),
      page_url,
      department_slug: cleanOptionalText(input.department_slug, 80),
      area_text: cleanOptionalText(input.area_text, 200),
      message,
      contact_name: cleanOptionalText(input.contact_name, 120),
      contact_email,
      contact_phone: cleanOptionalText(input.contact_phone, 40),
      marketing_consent: input.marketing_consent === true,
    },
  };
}
