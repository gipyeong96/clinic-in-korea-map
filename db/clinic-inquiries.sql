-- Clinic Inquiries & Lead Tracking (NC Consulting / Korea Clinic Map)
-- Run once in the Supabase SQL Editor before deploying the updated /feedback form.
-- Public (anon/authenticated) access is strictly INSERT-only on clinic_inquiries.
-- All reads, status updates, and manual clinic edits use SUPABASE_SERVICE_ROLE_KEY locally.

CREATE TABLE IF NOT EXISTS clinic_inquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquiry_type VARCHAR(40) NOT NULL CHECK (inquiry_type IN ('correction', 'missing_listing', 'suggestion', 'partnership')),
    clinic_id TEXT,
    clinic_name VARCHAR(200),
    page_url VARCHAR(1000),
    department_slug VARCHAR(80),
    area_text VARCHAR(200),
    message TEXT NOT NULL CHECK (char_length(message) BETWEEN 5 AND 3000),
    contact_name VARCHAR(120),
    contact_email VARCHAR(254) NOT NULL CHECK (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    contact_phone VARCHAR(40),
    marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
    marketing_consent_at TIMESTAMP WITH TIME ZONE,
    source VARCHAR(30) NOT NULL DEFAULT 'web_form' CHECK (source IN ('web_form', 'gmail', 'naver_mail')),
    status VARCHAR(30) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'diagnosed', 'approved', 'applied', 'replied', 'closed')),
    diagnosis_summary TEXT,
    proposed_changes JSONB NOT NULL DEFAULT '{}'::jsonb,
    sheet_row_synced_at TIMESTAMP WITH TIME ZONE,
    gmail_draft_id TEXT,
    handled_note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS clinic_inquiries_status_created_idx
    ON clinic_inquiries (status, created_at DESC);

ALTER TABLE clinic_inquiries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert for clinic_inquiries" ON clinic_inquiries;
CREATE POLICY "Allow public insert for clinic_inquiries"
    ON clinic_inquiries
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (
        status = 'new'
        AND source = 'web_form'
        AND diagnosis_summary IS NULL
        AND gmail_draft_id IS NULL
        AND sheet_row_synced_at IS NULL
    );

-- Audit trail for approved manual edits to clinics (protects overrides during HIRA refreshes).
CREATE TABLE IF NOT EXISTS clinic_manual_edits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID,
    hira_code TEXT,
    inquiry_id UUID REFERENCES clinic_inquiries(id) ON DELETE SET NULL,
    before_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    after_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    note TEXT,
    applied_by VARCHAR(100) NOT NULL DEFAULT 'elphaba-approved',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS clinic_manual_edits_hira_code_idx
    ON clinic_manual_edits (hira_code, created_at DESC);

ALTER TABLE clinic_manual_edits ENABLE ROW LEVEL SECURITY;
-- Intentionally no public SELECT/INSERT/UPDATE/DELETE policies; service_role only.
