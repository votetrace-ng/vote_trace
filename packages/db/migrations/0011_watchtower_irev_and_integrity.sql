-- =========================================================================
-- VoteTrace Nigeria - Migration 0011: VoteTrace Watchtower & Social Megaphone
-- 24/7 Passive Public INEC/IReV Uptime, Schema Diffs, Server/Bundle/CT-Log
-- Fingerprints, Result-Sheet Silent-Swap & EXIF Audits, Mathematical Anomalies,
-- and Omnichannel Broadcast Outbox.
-- =========================================================================

-- 1. MULTI-VANTAGE UPTIME & CALIBRATED LATENCY PROBES (APPEND-ONLY)
CREATE TABLE IF NOT EXISTS public.irev_uptime_probes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_key TEXT NOT NULL CHECK (target_key IN ('irev_home', 'irev_api', 'inec_main', 'inec_cvr')),
  target_label TEXT NOT NULL,
  target_url TEXT NOT NULL,
  vantage TEXT NOT NULL CHECK (vantage IN ('OVH_DIRECT', 'NYM_MIXNET', 'NG_CITIZEN_PULSE')),
  country_code TEXT,
  status TEXT NOT NULL CHECK (status IN ('UP', 'SLOW', 'HTTP_ERROR', 'TIMEOUT', 'DOWN')),
  http_status INT,
  latency_ms INT CHECK (latency_ms IS NULL OR latency_ms >= 0),
  content_length BIGINT,
  resolved_ip TEXT,
  asn_label TEXT,
  tls_sha256 TEXT,
  response_headers JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_irev_uptime_probes_target_time
  ON public.irev_uptime_probes (target_key, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_irev_uptime_probes_vantage_time
  ON public.irev_uptime_probes (vantage, checked_at DESC);

-- 2. CONFIRMED OUTAGE & DEGRADATION INCIDENTS
CREATE TABLE IF NOT EXISTS public.irev_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_code TEXT NOT NULL UNIQUE,
  target_key TEXT NOT NULL CHECK (target_key IN ('irev_home', 'irev_api', 'inec_main', 'inec_cvr')),
  incident_type TEXT NOT NULL CHECK (incident_type IN ('OUTAGE', 'DEGRADED', 'ERROR_SPIKE', 'GEO_SPLIT_VIEW')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  peak_latency_ms INT,
  failed_probe_count INT NOT NULL DEFAULT 1,
  vantages_affected TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  factual_summary TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_irev_incidents_active
  ON public.irev_incidents (is_active, started_at DESC);

-- 3. PUBLIC API JSON SCHEMA & FIELD-REMOVAL SNAPSHOTS (APPEND-ONLY)
CREATE TABLE IF NOT EXISTS public.irev_schema_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint_key TEXT NOT NULL,
  endpoint_url TEXT NOT NULL,
  schema_sha256 TEXT NOT NULL,
  field_paths JSONB NOT NULL DEFAULT '[]'::jsonb,
  added_fields TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  removed_fields TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  is_change_event BOOLEAN NOT NULL DEFAULT false,
  factual_summary TEXT NOT NULL,
  observed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_irev_schema_snapshots_endpoint
  ON public.irev_schema_snapshots (endpoint_key, observed_at DESC);

-- 4. SERVER, DNS/ASN, TLS/CT-LOG & LIVE JS-BUNDLE ORIGIN FINGERPRINTS (APPEND-ONLY)
CREATE TABLE IF NOT EXISTS public.irev_infra_fingerprints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_key TEXT NOT NULL,
  domain_name TEXT NOT NULL,
  dns_a_records TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  dns_ns_records TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  asn_number TEXT,
  hosting_provider TEXT,
  tls_cert_sha256 TEXT,
  tls_issuer TEXT,
  tls_valid_to TIMESTAMPTZ,
  html_sha256 TEXT,
  js_bundle_urls TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  js_bundle_sha256 TEXT,
  extracted_api_origins TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ct_log_new_subdomains TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  change_type TEXT NOT NULL DEFAULT 'BASELINE' CHECK (
    change_type IN (
      'BASELINE',
      'UNCHANGED',
      'ROUTINE_CDN_ROTATION',
      'JS_BUNDLE_REDEPLOY',
      'BACKEND_ORIGIN_SWITCH',
      'SERVER_ASN_SWITCH',
      'TLS_CERT_CHANGE',
      'NEW_CT_SUBDOMAIN',
      'SPLIT_HORIZON_DNS'
    )
  ),
  factual_summary TEXT NOT NULL,
  observed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_irev_infra_fingerprints_target
  ON public.irev_infra_fingerprints (target_key, observed_at DESC);

-- 5. PUBLIC IREV RESULT-SHEET SHA-256 SILENT-SWAP, PHASH & EXIF OBSERVATIONS
CREATE TABLE IF NOT EXISTS public.irev_file_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_url TEXT NOT NULL UNIQUE,
  polling_unit_id UUID REFERENCES public.polling_units(id) ON DELETE SET NULL,
  election_id UUID REFERENCES public.elections(id) ON DELETE SET NULL,
  content_type TEXT,
  byte_size BIGINT,
  first_sha256 TEXT NOT NULL,
  latest_sha256 TEXT NOT NULL,
  phash_64 TEXT,
  swap_detected BOOLEAN NOT NULL DEFAULT false,
  swap_count INT NOT NULL DEFAULT 0,
  swap_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata_status TEXT NOT NULL CHECK (metadata_status IN ('INTACT', 'PARTIAL', 'STRIPPED', 'UNKNOWN')),
  exif_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  document_created_at TIMESTAMPTZ,
  pre_poll_timestamp_flag BOOLEAN NOT NULL DEFAULT false,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_irev_file_obs_swap
  ON public.irev_file_observations (swap_detected, last_checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_irev_file_obs_phash
  ON public.irev_file_observations (phash_64) WHERE phash_64 IS NOT NULL;

-- 6. UNIFIED WATCHTOWER FACTUAL ANOMALY LEDGER
CREATE TABLE IF NOT EXISTS public.integrity_anomalies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dedupe_key TEXT UNIQUE,
  rule_code TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'INFO')),
  source_module TEXT NOT NULL,
  state_id INT REFERENCES public.states(id) ON DELETE SET NULL,
  local_government_id INT REFERENCES public.local_governments(id) ON DELETE SET NULL,
  ward_id INT REFERENCES public.wards(id) ON DELETE SET NULL,
  polling_unit_id UUID REFERENCES public.polling_units(id) ON DELETE SET NULL,
  election_id UUID REFERENCES public.elections(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  factual_summary TEXT NOT NULL,
  evidence_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  merkle_checkpoint_id UUID REFERENCES public.integrity_checkpoints(id) ON DELETE SET NULL,
  is_public BOOLEAN NOT NULL DEFAULT true,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_integrity_anomalies_public_time
  ON public.integrity_anomalies (is_public, detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_integrity_anomalies_severity
  ON public.integrity_anomalies (severity, detected_at DESC);

-- 7. WATCHTOWER MEGAPHONE: OMNICHANNEL SOCIAL BROADCAST OUTBOX
CREATE TABLE IF NOT EXISTS public.watchtower_broadcasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  broadcast_code TEXT NOT NULL UNIQUE,
  anomaly_id UUID REFERENCES public.integrity_anomalies(id) ON DELETE SET NULL,
  incident_id UUID REFERENCES public.irev_incidents(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (
    category IN ('DAILY_SCORECARD', 'OUTAGE_ALERT', 'INFRA_CHANGE', 'SCHEMA_CHANGE', 'FILE_SWAP', 'OVER_VOTING')
  ),
  severity TEXT NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'INFO')),
  headline TEXT NOT NULL,
  factual_subhead TEXT NOT NULL,
  x_copy TEXT NOT NULL,
  facebook_copy TEXT NOT NULL,
  whatsapp_copy TEXT NOT NULL,
  evidence_url TEXT NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'APPROVED' CHECK (
    approval_status IN ('PENDING_APPROVAL', 'APPROVED', 'PUBLISHED', 'DISMISSED')
  ),
  x_post_id TEXT,
  facebook_post_id TEXT,
  whatsapp_dispatched_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_watchtower_broadcasts_created
  ON public.watchtower_broadcasts (created_at DESC);

-- 8. IMMUTABILITY GUARDS ON APPEND-ONLY FORENSIC TABLES
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'forbid_mutation') THEN
    DROP TRIGGER IF EXISTS trg_irev_uptime_probes_immutable ON public.irev_uptime_probes;
    CREATE TRIGGER trg_irev_uptime_probes_immutable
      BEFORE UPDATE OR DELETE ON public.irev_uptime_probes
      FOR EACH ROW EXECUTE FUNCTION public.forbid_mutation();

    DROP TRIGGER IF EXISTS trg_irev_schema_snapshots_immutable ON public.irev_schema_snapshots;
    CREATE TRIGGER trg_irev_schema_snapshots_immutable
      BEFORE UPDATE OR DELETE ON public.irev_schema_snapshots
      FOR EACH ROW EXECUTE FUNCTION public.forbid_mutation();

    DROP TRIGGER IF EXISTS trg_irev_infra_fingerprints_immutable ON public.irev_infra_fingerprints;
    CREATE TRIGGER trg_irev_infra_fingerprints_immutable
      BEFORE UPDATE OR DELETE ON public.irev_infra_fingerprints
      FOR EACH ROW EXECUTE FUNCTION public.forbid_mutation();
  END IF;
END $$;

-- 9. ROW-LEVEL SECURITY (PUBLIC TRANSPARENCY READ, SERVICE-ROLE WRITE ONLY)
ALTER TABLE public.irev_uptime_probes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irev_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irev_schema_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irev_infra_fingerprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.irev_file_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrity_anomalies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchtower_broadcasts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='irev_uptime_probes' AND policyname='public_read_irev_uptime_probes') THEN
    CREATE POLICY public_read_irev_uptime_probes ON public.irev_uptime_probes FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='irev_incidents' AND policyname='public_read_irev_incidents') THEN
    CREATE POLICY public_read_irev_incidents ON public.irev_incidents FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='irev_schema_snapshots' AND policyname='public_read_irev_schema_snapshots') THEN
    CREATE POLICY public_read_irev_schema_snapshots ON public.irev_schema_snapshots FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='irev_infra_fingerprints' AND policyname='public_read_irev_infra_fingerprints') THEN
    CREATE POLICY public_read_irev_infra_fingerprints ON public.irev_infra_fingerprints FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='irev_file_observations' AND policyname='public_read_irev_file_observations') THEN
    CREATE POLICY public_read_irev_file_observations ON public.irev_file_observations FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='integrity_anomalies' AND policyname='public_read_integrity_anomalies') THEN
    CREATE POLICY public_read_integrity_anomalies ON public.integrity_anomalies FOR SELECT USING (is_public = true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='watchtower_broadcasts' AND policyname='public_read_watchtower_broadcasts') THEN
    CREATE POLICY public_read_watchtower_broadcasts ON public.watchtower_broadcasts FOR SELECT USING (approval_status IN ('APPROVED', 'PUBLISHED'));
  END IF;
END $$;

GRANT SELECT ON
  public.irev_uptime_probes,
  public.irev_incidents,
  public.irev_schema_snapshots,
  public.irev_infra_fingerprints,
  public.irev_file_observations,
  public.integrity_anomalies,
  public.watchtower_broadcasts
TO anon, authenticated;
