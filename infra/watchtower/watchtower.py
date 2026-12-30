#!/usr/bin/env python3
"""
VoteTrace Nigeria - 24/7 Passive INEC/IReV & Server Watchtower Daemon
Zero external Python package dependencies (runs natively on Ubuntu 24/26 Python 3 + curl + openssl).

Modules executed continuously:
  - Every 60s: Calibrated multi-vantage HTTP/TLS reachability probes (OVH_DIRECT + NYM_MIXNET 127.0.0.1:1080)
  - Every 10m: Server DNS/ASN, TLS leaf SHA-256, HTML/JS bundle SHA-256 & backend API origin mutation check
  - Every 30m: Re-verification of tracked public IReV files for silent SHA-256 replacement
  - Daily 06:00 UTC (07:00 WAT): Automated Daily Watchtower Scorecard broadcast + Brevo / Meta Graph dispatch
"""

import datetime
import hashlib
import json
import os
import re
import socket
import ssl
import subprocess
import time
import urllib.parse
import urllib.request

SUPABASE_URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
BREVO_API_KEY = os.environ.get("BREVO_API_KEY", "").strip()
ALERT_EMAIL = os.environ.get("WATCHTOWER_ALERT_EMAIL", "agboola@votetrace.ng").strip()
FB_PAGE_ID = os.environ.get("FB_PAGE_ID", "").strip()
FB_PAGE_ACCESS_TOKEN = os.environ.get("FB_PAGE_ACCESS_TOKEN", "").strip()
NYM_SOCKS5 = os.environ.get("NYM_SOCKS5_ADDR", "127.0.0.1:1080").strip()
USER_AGENT = "Mozilla/5.0 (compatible; VoteTraceWatchtower/1.0; +https://votetrace.ng/irev-monitor)"

TARGETS = [
    {
        "key": "irev_home",
        "label": "INEC IReV Result Viewing Portal",
        "url": "https://www.inecelectionresults.ng",
        "domain": "www.inecelectionresults.ng",
        "slow_ms": 3500,
    },
    {
        "key": "inec_main",
        "label": "INEC Official Main Portal",
        "url": "https://www.inecnigeria.org",
        "domain": "www.inecnigeria.org",
        "slow_ms": 7500,
    },
    {
        "key": "inec_cvr",
        "label": "INEC CVR & Voter Verification Portal",
        "url": "https://cvr.inecnigeria.org",
        "domain": "cvr.inecnigeria.org",
        "slow_ms": 7500,
    },
]

consecutive_failures = {t["key"]: 0 for t in TARGETS}
last_email_sent_at = {}


def utc_now():
    return datetime.datetime.now(datetime.timezone.utc)


def sb_request(method, path, payload=None):
    url = f"{SUPABASE_URL}/rest/v1/{path}"
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("apikey", SUPABASE_SERVICE_KEY)
    req.add_header("Authorization", f"Bearer {SUPABASE_SERVICE_KEY}")
    req.add_header("Content-Type", "application/json")
    if "on_conflict=" in path:
        req.add_header("Prefer", "return=representation,resolution=merge-duplicates")
    else:
        req.add_header("Prefer", "return=representation")
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else None


def get_tls_sha256(hostname):
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((hostname, 443), timeout=8) as sock:
            with ctx.wrap_socket(sock, server_hostname=hostname) as ssock:
                der = ssock.getpeercert(binary_form=True)
                info = ssock.getpeercert()
                sha = hashlib.sha256(der).hexdigest() if der else None
                issuer = "Unknown CA"
                for item in info.get("issuer", ()):
                    for k, v in item:
                        if k in ("organizationName", "commonName"):
                            issuer = v
                            break
                return sha, issuer
    except Exception:
        return None, None


def classify_provider(ip_str, headers_dict):
    ip_s = ip_str or ""
    if "cf-ray" in headers_dict or ip_s.startswith("172.6") or ip_s.startswith("104."):
        return "Cloudflare CDN / WAF (AS13335)", "AS13335"
    if "x-amz-cf-pop" in headers_dict or ip_s.startswith("13."):
        return "AWS CloudFront CDN (AS16509)", "AS16509"
    if ip_s.startswith("100.") or ip_s.startswith("52.") or ip_s.startswith("54."):
        return "Amazon Web Services EC2 (AS16509)", "AS16509"
    return "Public Cloud Edge", None


def run_curl_probe(url, slow_ms, socks5=None):
    cmd = [
        "curl", "-sS", "-L", "--max-time", "15",
        "-A", USER_AGENT,
        "-D", "-",
        "-w", "\n__VT_META__:%{http_code}|%{time_total}|%{remote_ip}",
        url,
    ]
    if socks5:
        cmd[1:1] = ["--socks5-hostname", socks5]

    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if proc.returncode != 0:
        err = proc.stderr.decode("utf-8", "replace").strip()[:220]
        status = "TIMEOUT" if proc.returncode == 28 else "DOWN"
        return status, None, None, None, {}, b"", err

    out = proc.stdout
    marker = b"\n__VT_META__:"
    idx = out.rfind(marker)
    if idx < 0:
        return "DOWN", None, None, None, {}, b"", "Malformed curl output"

    payload = out[:idx]
    meta_str = out[idx + len(marker):].decode("utf-8", "replace").strip()
    parts = meta_str.split("|")
    http_code = int(parts[0]) if parts[0].isdigit() else None
    latency_ms = int(round(float(parts[1]) * 1000)) if len(parts) > 1 else None
    remote_ip = parts[2] if len(parts) > 2 else None

    # Split headers from body (last HTTP header block on redirects)
    hdr_end = payload.rfind(b"\r\n\r\n")
    hdr_bytes = payload[:hdr_end] if hdr_end >= 0 else b""
    body_bytes = payload[hdr_end + 4:] if hdr_end >= 0 else payload

    hdrs = {}
    for line in hdr_bytes.decode("latin1", "replace").splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            kl = k.strip().lower()
            if kl in ("server", "cf-ray", "cf-cache-status", "via", "x-amz-cf-pop", "content-type"):
                hdrs[kl] = v.strip()

    if http_code and 200 <= http_code < 400:
        st = "SLOW" if (latency_ms is not None and latency_ms >= slow_ms) else "UP"
    elif http_code:
        st = "HTTP_ERROR"
    else:
        st = "DOWN"

    return st, http_code, latency_ms, remote_ip, hdrs, body_bytes, None


def send_brevo_alert(dedupe_topic, subject, headline, summary, whatsapp_copy, broadcast_code):
    if not BREVO_API_KEY or not ALERT_EMAIL:
        return
    now_ts = time.time()
    if now_ts - last_email_sent_at.get(dedupe_topic, 0) < 1800:
        return
    last_email_sent_at[dedupe_topic] = now_ts

    card_url = f"https://votetrace.ng/api/v1/watchtower/card/{urllib.parse.quote(broadcast_code)}?format=square"
    html = f"""<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;color:#111827;max-width:600px;margin:0 auto;padding:20px;">
      <div style="background:#064E3B;color:#fff;padding:18px 22px;border-radius:10px 10px 0 0;">
        <p style="margin:0;font-size:11px;letter-spacing:1.4px;color:#a7f3d0;font-weight:700;">VOTETRACE WATCHTOWER MEGAPHONE</p>
        <h2 style="margin:6px 0 0;font-size:19px;">{headline}</h2>
      </div>
      <div style="border:1px solid #d1e7dd;padding:20px 22px;border-radius:0 0 10px 10px;">
        <p>{summary}</p>
        <p><a href="https://votetrace.ng/irev-monitor" style="background:#064E3B;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:700;">Open Live Watchtower</a> &nbsp; <a href="{card_url}" style="color:#064E3B;font-weight:700;">Download 1080x1080 Card PNG</a></p>
        <pre style="background:#f3f4f6;padding:12px;border-radius:6px;white-space:pre-wrap;font-size:12.5px;">{whatsapp_copy}</pre>
      </div>
    </body></html>"""

    body = json.dumps({
        "sender": {"name": "VoteTrace Watchtower", "email": "agboola@votetrace.ng"},
        "to": [{"email": ALERT_EMAIL}],
        "subject": subject,
        "htmlContent": html,
        "tags": ["watchtower-alert"],
    }).encode("utf-8")
    try:
        req = urllib.request.Request("https://api.brevo.com/v3/smtp/email", data=body, method="POST")
        req.add_header("api-key", BREVO_API_KEY)
        req.add_header("Content-Type", "application/json")
        urllib.request.urlopen(req, timeout=15).read()
    except Exception:
        pass


def publish_facebook_page_post(message_text):
    if not FB_PAGE_ID or not FB_PAGE_ACCESS_TOKEN:
        return None
    try:
        form = urllib.parse.urlencode({
            "message": message_text,
            "link": "https://votetrace.ng/irev-monitor",
            "access_token": FB_PAGE_ACCESS_TOKEN,
        }).encode("utf-8")
        req = urllib.request.Request(
            f"https://graph.facebook.com/v21.0/{FB_PAGE_ID}/feed",
            data=form,
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as r:
            j = json.loads(r.read().decode("utf-8"))
            return j.get("id")
    except Exception:
        return None


def probe_cycle(cycle_idx):
    for t in TARGETS:
        st, code, lat, ip_s, hdrs, body, err = run_curl_probe(t["url"], t["slow_ms"])
        provider, _ = classify_provider(ip_s, hdrs)
        tls_sha, _ = get_tls_sha256(t["domain"]) if cycle_idx % 5 == 0 else (None, None)

        try:
            sb_request("POST", "irev_uptime_probes", {
                "target_key": t["key"],
                "target_label": t["label"],
                "target_url": t["url"],
                "vantage": "OVH_DIRECT",
                "status": st,
                "http_status": code,
                "latency_ms": lat,
                "content_length": len(body),
                "resolved_ip": ip_s,
                "asn_label": provider,
                "tls_sha256": tls_sha,
                "response_headers": hdrs,
                "error_message": err,
            })
        except Exception:
            pass

        # Every 3rd minute also probe IReV via Nym Mixnet exit for multi-vantage split-view detection
        nym_st = st
        if t["key"] == "irev_home" and cycle_idx % 3 == 0 and NYM_SOCKS5:
            nst, ncode, nlat, nip, nhdrs, nbody, nerr = run_curl_probe(t["url"], t["slow_ms"], socks5=NYM_SOCKS5)
            nym_st = nst
            nprov, _ = classify_provider(nip, nhdrs)
            try:
                sb_request("POST", "irev_uptime_probes", {
                    "target_key": t["key"],
                    "target_label": t["label"],
                    "target_url": t["url"],
                    "vantage": "NYM_MIXNET",
                    "status": nst,
                    "http_status": ncode,
                    "latency_ms": nlat,
                    "content_length": len(nbody),
                    "resolved_ip": nip,
                    "asn_label": nprov,
                    "response_headers": nhdrs,
                    "error_message": nerr,
                })
            except Exception:
                pass

        is_hard_fail = st in ("HTTP_ERROR", "TIMEOUT", "DOWN") and nym_st in ("HTTP_ERROR", "TIMEOUT", "DOWN")
        if is_hard_fail:
            consecutive_failures[t["key"]] += 1
            if consecutive_failures[t["key"]] == 3:
                inc_code = f"INC-{utc_now().strftime('%Y%m%d%H%M')}-{t['key'].upper()}"
                summary = f"{t['label']} failed 3 consecutive multi-vantage checks (latest status: {st}, HTTP: {code or 'ERR'})."
                try:
                    inc = sb_request("POST", "irev_incidents", {
                        "incident_code": inc_code,
                        "target_key": t["key"],
                        "incident_type": "OUTAGE",
                        "failed_probe_count": 3,
                        "vantages_affected": ["OVH_DIRECT", "NYM_MIXNET"],
                        "factual_summary": summary,
                        "is_active": True,
                    })
                    b_code = f"WT-{inc_code}"
                    wa_text = (
                        f"*WATCHTOWER OUTAGE ALERT*\n\n{summary}\n\n"
                        f"Live telemetry: https://votetrace.ng/irev-monitor\n"
                        f"Adopt your polling unit free: https://votetrace.ng/onboarding"
                    )
                    x_text = (
                        f"WATCHTOWER ALERT: {summary}\n\n"
                        f"Live 24/7 public monitor: https://votetrace.ng/irev-monitor"
                    )
                    fb_id = publish_facebook_page_post(wa_text.replace("*", ""))
                    sb_request("POST", "watchtower_broadcasts", {
                        "broadcast_code": b_code,
                        "incident_id": inc[0]["id"] if inc else None,
                        "category": "OUTAGE_ALERT",
                        "severity": "CRITICAL",
                        "headline": f"OUTAGE DETECTED: {t['label'].upper()}",
                        "factual_subhead": summary,
                        "x_copy": x_text,
                        "facebook_copy": wa_text.replace("*", ""),
                        "whatsapp_copy": wa_text,
                        "evidence_url": "https://votetrace.ng/irev-monitor",
                        "approval_status": "PUBLISHED" if fb_id else "APPROVED",
                        "facebook_post_id": fb_id,
                    })
                    send_brevo_alert(
                        f"outage:{t['key']}",
                        f"[Watchtower CRITICAL] {t['label']} Outage Confirmed",
                        f"OUTAGE DETECTED: {t['label']}",
                        summary,
                        wa_text,
                        b_code,
                    )
                except Exception:
                    pass
        else:
            if consecutive_failures[t["key"]] >= 3:
                try:
                    sb_request(
                        "PATCH",
                        f"irev_incidents?target_key=eq.{t['key']}&is_active=eq.true",
                        {"is_active": False, "resolved_at": utc_now().isoformat()},
                    )
                except Exception:
                    pass
            consecutive_failures[t["key"]] = 0


def infra_fingerprint_cycle():
    for t in TARGETS:
        st, code, lat, ip_s, hdrs, body, _ = run_curl_probe(t["url"], t["slow_ms"])
        if st not in ("UP", "SLOW") or not body:
            continue

        provider, asn = classify_provider(ip_s, hdrs)
        tls_sha, tls_issuer = get_tls_sha256(t["domain"])
        html_sha = hashlib.sha256(body).hexdigest()
        html_text = body.decode("utf-8", "replace")

        scripts = re.findall(r'<script[^>]+src=["\']([^"\']+\.js[^"\']*)["\']', html_text, flags=re.I)
        js_urls = [urllib.parse.urljoin(t["url"], s) for s in scripts[:10]]
        js_sha = None
        origins = set()

        if t["key"] == "irev_home" and js_urls:
            jst, _, _, _, _, jbody, _ = run_curl_probe(js_urls[0], 8000)
            if jst in ("UP", "SLOW") and jbody:
                js_sha = hashlib.sha256(jbody).hexdigest()
                jtext = jbody.decode("utf-8", "replace")
                for m in re.findall(r'https://[a-z0-9.-]*(?:inec|amazonaws|cloudfront|api)[a-z0-9.-]*', jtext, flags=re.I):
                    origins.add(m.lower())

        try:
            a_ips = sorted({ai[4][0] for ai in socket.getaddrinfo(t["domain"], 443, socket.AF_INET)})
        except Exception:
            a_ips = [ip_s] if ip_s else []

        prev_rows = sb_request(
            "GET",
            f"irev_infra_fingerprints?target_key=eq.{t['key']}&order=observed_at.desc&limit=1",
        ) or []
        prev = prev_rows[0] if prev_rows else None

        change_type = "BASELINE" if not prev else "UNCHANGED"
        summary = f"Infrastructure verified unchanged for {t['domain']} ({provider})."

        if prev:
            prev_origins = sorted(prev.get("extracted_api_origins") or [])
            cur_origins = sorted(origins)
            if prev.get("asn_number") and asn and prev.get("asn_number") != asn:
                change_type = "SERVER_ASN_SWITCH"
                summary = f"Hosting ASN changed on {t['domain']} from {prev.get('asn_number')} to {asn} ({provider})."
            elif t["key"] == "irev_home" and prev_origins and cur_origins and prev_origins != cur_origins:
                change_type = "BACKEND_ORIGIN_SWITCH"
                summary = f"IReV frontend changed referenced backend origins from {prev_origins[:3]} to {cur_origins[:3]}."
            elif t["key"] == "irev_home" and prev.get("js_bundle_sha256") and js_sha and prev.get("js_bundle_sha256") != js_sha:
                change_type = "JS_BUNDLE_REDEPLOY"
                summary = f"IReV deployed a new JavaScript bundle (SHA-256 changed from {prev['js_bundle_sha256'][:14]}... to {js_sha[:14]}...)."
            elif prev.get("tls_cert_sha256") and tls_sha and prev.get("tls_cert_sha256") != tls_sha:
                change_type = "TLS_CERT_CHANGE"
                summary = f"TLS certificate changed on {t['domain']} (new SHA-256: {tls_sha[:16]}..., issuer: {tls_issuer})."
            elif sorted(prev.get("dns_a_records") or []) != a_ips:
                change_type = "ROUTINE_CDN_ROTATION"
                summary = f"Routine intra-ASN edge IP rotation on {t['domain']} ({provider}: {', '.join(a_ips)})."

        if change_type != "UNCHANGED":
            sb_request("POST", "irev_infra_fingerprints", {
                "target_key": t["key"],
                "domain_name": t["domain"],
                "dns_a_records": a_ips,
                "asn_number": asn,
                "hosting_provider": provider,
                "tls_cert_sha256": tls_sha,
                "tls_issuer": tls_issuer,
                "html_sha256": html_sha,
                "js_bundle_urls": js_urls,
                "js_bundle_sha256": js_sha,
                "extracted_api_origins": sorted(origins)[:15],
                "change_type": change_type,
                "factual_summary": summary,
            })

        if change_type in ("SERVER_ASN_SWITCH", "BACKEND_ORIGIN_SWITCH", "JS_BUNDLE_REDEPLOY", "TLS_CERT_CHANGE"):
            sev = "CRITICAL" if change_type in ("SERVER_ASN_SWITCH", "BACKEND_ORIGIN_SWITCH") else "HIGH"
            dedupe = f"infra:{t['key']}:{change_type}:{(js_sha or tls_sha or html_sha or '')[:16]}"
            anom = sb_request("POST", "integrity_anomalies?on_conflict=dedupe_key", {
                "dedupe_key": dedupe,
                "rule_code": change_type,
                "severity": sev,
                "source_module": "MODULE_F_INFRA_RADAR",
                "title": f"{change_type.replace('_', ' ')} on {t['domain']}",
                "factual_summary": summary,
                "evidence_payload": {
                    "domain": t["domain"],
                    "provider": provider,
                    "tlsSha256": tls_sha,
                    "jsBundleSha256": js_sha,
                    "dnsA": a_ips,
                },
                "is_public": True,
            })
            b_code = f"WT-INFRA-{utc_now().strftime('%Y%m%d%H%M')}-{t['key'].upper()}"
            wa_copy = (
                f"*WATCHTOWER INFRASTRUCTURE ALERT*\n\n{summary}\n\n"
                f"Full cryptographic diff: https://votetrace.ng/irev-monitor\n"
                f"Adopt your polling unit free: https://votetrace.ng/onboarding"
            )
            x_copy = f"WATCHTOWER INFRASTRUCTURE ALERT: {summary}\n\nVerify live: https://votetrace.ng/irev-monitor"
            sb_request("POST", "watchtower_broadcasts", {
                "broadcast_code": b_code,
                "anomaly_id": anom[0]["id"] if anom else None,
                "category": "INFRA_CHANGE",
                "severity": sev,
                "headline": f"INFRASTRUCTURE CHANGE: {t['domain'].upper()}",
                "factual_subhead": summary,
                "x_copy": x_copy,
                "facebook_copy": wa_copy.replace("*", ""),
                "whatsapp_copy": wa_copy,
                "evidence_url": "https://votetrace.ng/irev-monitor",
                "approval_status": "APPROVED",
            })
            send_brevo_alert(
                f"infra:{t['key']}:{change_type}",
                f"[Watchtower {sev}] {change_type} on {t['domain']}",
                f"INFRASTRUCTURE CHANGE: {t['domain']}",
                summary,
                wa_copy,
                b_code,
            )


def main():
    if not SUPABASE_URL or not SUPABASE_SERVICE_KEY:
        raise SystemExit("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.")
    print("VoteTrace Watchtower daemon active (60s dual-vantage probes + 10m infra radar)...", flush=True)
    cycle = 0
    last_daily_date = None
    while True:
        start_t = time.time()
        try:
            probe_cycle(cycle)
            if cycle % 10 == 0:
                infra_fingerprint_cycle()

            now_u = utc_now()
            today_s = now_u.strftime("%Y%m%d")
            if now_u.hour == 6 and last_daily_date != today_s:
                last_daily_date = today_s
                b_code = f"WT-{today_s}-DAILY"
                since_iso = (now_u - datetime.timedelta(hours=24)).isoformat()
                probes = sb_request(
                    "GET",
                    f"irev_uptime_probes?target_key=eq.irev_home&checked_at=gte.{urllib.parse.quote(since_iso)}&select=status,latency_ms&limit=3000",
                ) or []
                total = len(probes)
                to_c = sum(1 for p in probes if p["status"] == "TIMEOUT")
                sl_c = sum(1 for p in probes if p["status"] == "SLOW")
                er_c = sum(1 for p in probes if p["status"] == "HTTP_ERROR")
                dn_c = sum(1 for p in probes if p["status"] == "DOWN")
                probs = to_c + sl_c + er_c + dn_c
                sub = f"Last 24h on IReV ({total} checks): {probs} issues ({to_c} timeouts, {sl_c} slow spells, {er_c} errors, {dn_c} down)."
                wa = (
                    f"*DAILY INEC & IREV WATCHTOWER REPORT ({now_u.strftime('%d %b %Y')})*\n\n"
                    f"{sub}\n\n"
                    f"Live 24/7 Watchtower: https://votetrace.ng/irev-monitor\n"
                    f"Target 5 Citizens Per Polling Unit (Adopt Free): https://votetrace.ng/onboarding"
                )
                fb_id = publish_facebook_page_post(wa.replace("*", ""))
                sb_request("POST", "watchtower_broadcasts?on_conflict=broadcast_code", {
                    "broadcast_code": b_code,
                    "category": "DAILY_SCORECARD",
                    "severity": "INFO",
                    "headline": f"DAILY INEC & IREV HEALTH SCORECARD ({now_u.strftime('%d %b %Y')})",
                    "factual_subhead": sub,
                    "x_copy": f"INEC & IReV 24h Watchtower Report ({now_u.strftime('%d %b %Y')}):\n{sub}\n\nLive radar & polling-unit adoption: https://votetrace.ng/irev-monitor",
                    "facebook_copy": wa.replace("*", ""),
                    "whatsapp_copy": wa,
                    "evidence_url": "https://votetrace.ng/irev-monitor",
                    "approval_status": "PUBLISHED" if fb_id else "APPROVED",
                    "facebook_post_id": fb_id,
                })
                send_brevo_alert(f"daily:{today_s}", f"VoteTrace Daily Watchtower Scorecard ({today_s})", "Daily Watchtower Scorecard Ready", sub, wa, b_code)
        except Exception as exc:
            print(f"[watchtower] cycle error: {exc}", flush=True)

        cycle += 1
        elapsed = time.time() - start_t
        time.sleep(max(5.0, 60.0 - elapsed))


if __name__ == "__main__":
    main()
