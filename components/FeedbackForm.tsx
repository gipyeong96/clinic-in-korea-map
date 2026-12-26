'use client';

import { useState } from 'react';
import {
  FEEDBACK_EMAIL,
  InquiryType,
  feedbackMail,
  normalizeInquiryType,
} from '@/lib/feedback';

interface FeedbackFormProps {
  initialType: string;
  initialClinicId?: string;
  initialName?: string;
  initialUrl?: string;
  initialDepartment?: string;
  initialArea?: string;
}

export default function FeedbackForm({
  initialType,
  initialClinicId = '',
  initialName = '',
  initialUrl = '',
  initialDepartment = '',
  initialArea = '',
}: FeedbackFormProps) {
  const [type, setType] = useState<InquiryType>(normalizeInquiryType(initialType));
  const [clinicName, setClinicName] = useState(initialName);
  const [pageUrl, setPageUrl] = useState(initialUrl);
  const [departmentSlug, setDepartmentSlug] = useState(initialDepartment);
  const [areaText, setAreaText] = useState(initialArea);
  const [message, setMessage] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [websiteHp, setWebsiteHp] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const showListingScopeFields =
    type === 'missing_listing' || Boolean(departmentSlug || areaText);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitted(false);
    setErrorMsg('');

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiry_type: type,
          clinic_id: initialClinicId || undefined,
          clinic_name: clinicName,
          page_url: pageUrl,
          department_slug: departmentSlug,
          area_text: areaText,
          message,
          contact_name: contactName,
          contact_email: contactEmail,
          contact_phone: contactPhone,
          marketing_consent: marketingConsent,
          website_hp: websiteHp,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrorMsg(
          result.error ||
            'Unable to save your request right now. Please try again or email us directly.'
        );
        return;
      }

      setSubmitted(true);
      setMessage('');
    } catch {
      setErrorMsg(
        'Network error while submitting your request. Please try again or use the email button below.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-5 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm" onSubmit={handleSubmit}>
      <label className="block font-semibold text-sm">
        Request type · 요청 유형
        <select
          value={type}
          onChange={(e) => {
            setType(normalizeInquiryType(e.target.value));
            setSubmitted(false);
            setErrorMsg('');
          }}
          className="mt-2 block w-full min-h-11 rounded-lg border border-slate-300 bg-white p-3 font-normal"
        >
          <option value="correction">
            Report incorrect clinic information · 병원 정보 수정 요청
          </option>
          <option value="missing_listing">
            Clinic missing from a region/department list · 특정 지역·진료과 미노출 문의
          </option>
          <option value="partnership">
            International patient / premium listing inquiry · 해외환자 유치·프리미엄 문의
          </option>
          <option value="suggestion">Suggest a feature · 기능 제안</option>
        </select>
      </label>

      <label className="block font-semibold text-sm">
        Clinic name · 병원명 (국문/영문)
        <input
          value={clinicName}
          onChange={(e) => setClinicName(e.target.value)}
          maxLength={200}
          placeholder="e.g., Gangnam Example Clinic / 강남예시의원"
          className="mt-2 block w-full min-h-11 rounded-lg border border-slate-300 p-3 font-normal"
        />
      </label>

      <label className="block font-semibold text-sm">
        Clinic or list page link (optional) · 관련 페이지 링크 (선택)
        <input
          type="url"
          value={pageUrl}
          onChange={(e) => setPageUrl(e.target.value)}
          maxLength={1000}
          placeholder="https://map.clinicinkorea.com/..."
          className="mt-2 block w-full min-h-11 rounded-lg border border-slate-300 p-3 font-normal"
        />
      </label>

      {showListingScopeFields && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block font-semibold text-sm">
            Department · 진료과
            <input
              value={departmentSlug}
              onChange={(e) => setDepartmentSlug(e.target.value)}
              maxLength={80}
              placeholder="e.g., dermatology / 피부과"
              className="mt-2 block w-full min-h-11 rounded-lg border border-slate-300 p-3 font-normal"
            />
          </label>
          <label className="block font-semibold text-sm">
            Region or station · 지역/역
            <input
              value={areaText}
              onChange={(e) => setAreaText(e.target.value)}
              maxLength={200}
              placeholder="e.g., Songpa-gu / 송파구"
              className="mt-2 block w-full min-h-11 rounded-lg border border-slate-300 p-3 font-normal"
            />
          </label>
        </div>
      )}

      <label className="block font-semibold text-sm">
        Request details (required) · 요청 내용 (필수)
        <textarea
          required
          minLength={5}
          maxLength={3000}
          rows={6}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setSubmitted(false);
          }}
          placeholder={
            type === 'missing_listing'
              ? 'Please tell us which region/department list your clinic should appear on, plus your Korean address. (예: 송파구 피부과 목록에 보이지 않습니다. 정확한 주소를 함께 적어 주세요.)'
              : 'Share the correct English name, address, phone number, map location, or details to update. (예: 수정할 영문 병원명·이전 주소·지도 위치 등을 적어 주세요.)'
          }
          className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal"
        />
      </label>

      <div className="border-t border-slate-100 pt-4 space-y-4">
        <p className="text-sm font-bold text-slate-800">
          Contact details · 회신받을 연락처
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block font-semibold text-sm">
            Name / role (optional) · 담당자 성함/직함 (선택)
            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              maxLength={120}
              placeholder="e.g., Kim Min-su / Manager"
              className="mt-2 block w-full min-h-11 rounded-lg border border-slate-300 p-3 font-normal"
            />
          </label>
          <label className="block font-semibold text-sm">
            Phone (optional) · 연락처 (선택)
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              maxLength={40}
              placeholder="e.g., 02-1234-5678"
              className="mt-2 block w-full min-h-11 rounded-lg border border-slate-300 p-3 font-normal"
            />
          </label>
        </div>

        <label className="block font-semibold text-sm">
          Reply email (required) · 회신 이메일 (필수)
          <input
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            maxLength={254}
            placeholder="you@clinic.com"
            className="mt-2 block w-full min-h-11 rounded-lg border border-slate-300 p-3 font-normal"
          />
        </label>
      </div>

      {/* Honeypot anti-spam field */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={websiteHp}
            onChange={(e) => setWebsiteHp(e.target.value)}
          />
        </label>
      </div>

      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs sm:text-sm text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={marketingConsent}
          onChange={(e) => setMarketingConsent(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0"
        />
        <span>
          <strong>Optional:</strong> Receive information about international patient attraction and premium clinic listings (top placement, editorial articles) from Clinic in Korea / NC Consulting.
          <span className="block text-xs text-slate-500 mt-1">
            (선택) 앤씨컨설팅(Clinic in Korea)의 해외환자 유치 및 프리미엄 리스팅(상단 노출·아티클) 안내 수신에 동의합니다.
          </span>
        </span>
      </label>

      <p className="text-xs text-slate-600">
        For clinic information and inquiries only. Please do not include medical records or sensitive patient data.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="min-h-11 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 px-6 py-3 font-semibold text-white text-sm transition"
        >
          {submitting ? 'Submitting...' : 'Submit request · 요청 접수'}
        </button>
      </div>

      {submitted && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 space-y-1"
        >
          <p className="font-bold">Thank you — your request has been received.</p>
          <p className="text-xs sm:text-sm">
            We will verify the details against public healthcare records and reply from{' '}
            <span className="font-semibold">{FEEDBACK_EMAIL}</span>. (정상 접수되었습니다. 확인 후 회신드리겠습니다.)
          </p>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 space-y-3"
        >
          <p>{errorMsg}</p>
          <a
            href={feedbackMail(type, message, pageUrl, clinicName)}
            className="inline-flex min-h-11 items-center rounded-lg border border-rose-300 bg-white px-4 py-2 font-semibold text-rose-900"
          >
            Open email app ({FEEDBACK_EMAIL})
          </a>
        </div>
      )}

      <p className="text-xs text-slate-500 pt-1">
        Prefer email? Write directly to{' '}
        <a className="underline break-all" href={`mailto:${FEEDBACK_EMAIL}`}>
          {FEEDBACK_EMAIL}
        </a>
        .
      </p>
    </form>
  );
}
