-- =========================================================================
-- VoteTrace Nigeria - Migration 0012: Partner Organization Logo Support
-- Adds logo_url column to partner_organizations for homepage & /partners showcase.
-- =========================================================================

ALTER TABLE public.partner_organizations
  ADD COLUMN IF NOT EXISTS logo_url TEXT;

ALTER TABLE public.partner_organizations
  DROP CONSTRAINT IF EXISTS chk_partner_logo_url_safe;
ALTER TABLE public.partner_organizations
  ADD CONSTRAINT chk_partner_logo_url_safe
  CHECK (
    logo_url IS NULL
    OR logo_url ~ '^https://[^[:space:]]{4,500}$'
    OR logo_url ~ '^/partners/logos/[a-zA-Z0-9._-]{3,120}$'
  );
