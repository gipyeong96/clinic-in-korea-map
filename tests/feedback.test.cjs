const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

const m = { exports: {} };
new Function(
  'module',
  'exports',
  ts.transpileModule(fs.readFileSync('lib/feedback.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText
)(m, m.exports);

const {
  FEEDBACK_EMAIL,
  feedbackMail,
  clinicCorrectionLink,
  missingListingLink,
  validateInquiryInput,
} = m.exports;

test('feedback email uses jowilder96@gmail.com and safely encodes clinic links, line breaks and query delimiters', () => {
  assert.equal(FEEDBACK_EMAIL, 'jowilder96@gmail.com');
  const link = feedbackMail(
    'correction',
    'Address is wrong & needs fixing\n한글도 확인',
    'https://map.clinicinkorea.com/clinics/detail/test?x=1&y=2'
  );
  const url = new URL(link);
  assert.equal(url.pathname, FEEDBACK_EMAIL);
  assert.equal(url.searchParams.size, 2);
  assert.match(url.searchParams.get('subject'), /Incorrect clinic information/);
  assert.match(url.searchParams.get('body'), /x=1&y=2/);
  assert.match(url.searchParams.get('body'), /한글도 확인/);
  assert.match(
    new URL(feedbackMail('unknown', ' Idea ', '')).searchParams.get('subject'),
    /Feature suggestion/
  );
  assert.match(
    new URL(feedbackMail('missing_listing', 'Not shown', '')).searchParams.get('subject'),
    /Clinic missing from list/
  );
  assert.match(
    new URL(feedbackMail('partnership', 'Interested', '')).searchParams.get('subject'),
    /premium listing/i
  );
});

test('clinic feedback and missing listing links encode query params without altering the recipient', () => {
  const feedback = new URL(clinicCorrectionLink('clinic&other=1'), 'https://example.com');
  assert.equal(feedback.searchParams.get('clinic'), 'clinic&other=1');
  assert.equal(feedback.searchParams.size, 2);

  const missing = new URL(
    missingListingLink('dermatology', 'songpa', 'https://map.clinicinkorea.com/clinics/dermatology/songpa'),
    'https://example.com'
  );
  assert.equal(missing.searchParams.get('type'), 'missing_listing');
  assert.equal(missing.searchParams.get('department'), 'dermatology');
  assert.equal(missing.searchParams.get('area'), 'songpa');
  assert.equal(
    missing.searchParams.get('url'),
    'https://map.clinicinkorea.com/clinics/dermatology/songpa'
  );

  const mail = new URL(
    feedbackMail('correction', 'Wrong phone', 'https://map.clinicinkorea.com/clinics/detail/test', 'Clinic & 한국 병원')
  );
  assert.equal(mail.pathname, FEEDBACK_EMAIL);
  assert.match(mail.searchParams.get('body'), /Clinic: Clinic & 한국 병원/);
  assert.match(mail.searchParams.get('body'), /Wrong phone/);
});

test('validateInquiryInput accepts valid inquiries, flags honeypot spam, and rejects invalid inputs', () => {
  const spam = validateInquiryInput({ website_hp: 'http://spam.example' });
  assert.equal(spam.spam, true);

  const valid = validateInquiryInput({
    inquiry_type: 'missing_listing',
    clinic_name: '  송파피부과의원  ',
    page_url: 'https://map.clinicinkorea.com/clinics/dermatology/songpa',
    department_slug: 'dermatology',
    area_text: '송파구',
    message: '송파구 피부과 목록에 보이지 않습니다.',
    contact_name: '김민수 실장',
    contact_email: ' manager@clinic.kr ',
    contact_phone: '02-1234-5678',
    marketing_consent: true,
    website_hp: '',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data.clinic_name, '송파피부과의원');
  assert.equal(valid.data.contact_email, 'manager@clinic.kr');
  assert.equal(valid.data.marketing_consent, true);

  const consentedString = validateInquiryInput({
    inquiry_type: 'correction',
    contact_email: 'a@b.co',
    message: 'Wrong phone number shown.',
    marketing_consent: 'true',
  });
  assert.equal(consentedString.ok, true);
  assert.equal(consentedString.data.marketing_consent, false);

  assert.equal(
    validateInquiryInput({ inquiry_type: 'bad', contact_email: 'a@b.co', message: 'Valid message' }).ok,
    false
  );
  assert.equal(
    validateInquiryInput({ inquiry_type: 'correction', contact_email: 'not-an-email', message: 'Valid message' }).ok,
    false
  );
  assert.equal(
    validateInquiryInput({ inquiry_type: 'correction', contact_email: 'a@b.co', message: 'hi' }).ok,
    false
  );
  assert.equal(
    validateInquiryInput({
      inquiry_type: 'correction',
      contact_email: 'a@b.co',
      message: 'Valid message',
      page_url: 'javascript:alert(1)',
    }).ok,
    false
  );
});
