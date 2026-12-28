import { headers } from "next/headers";
import { Resend } from "resend";

// Felles for skjemaene som sendes til x@verkstedpakken.no.

// Strip BOM, zero-width og kontrolltegn som sniker seg inn når en API-nøkkel
// limes fra en BOM-prefikset fil. Et slikt tegn får Resend-konstruktøren til
// å kaste «Cannot convert argument to a ByteString» ved modul-lasting.
const RESEND_API_KEY = process.env.RESEND_API_KEY
  ?.replace(/[\u0000-\u001F\u007F-\u009F\u200B\uFEFF]/g, "")
  .trim();

// Lat konstruksjon: new Resend(undefined) kaster ved lasting og ville tatt
// hele actionen med seg. Bygg kun når nøkkelen finnes, og la en misdannet
// nøkkel degradere pent i stedet for å bli en 500.
let resend: Resend | null = null;
if (RESEND_API_KEY) {
  try {
    resend = new Resend(RESEND_API_KEY);
  } catch (e) {
    console.error("Failed to construct Resend client:", e);
  }
}

export { resend };

// Enkel in-memory rate limit — holder for lav trafikk / én instans.
const RL_WINDOW_MS = 60_000;
const RL_MAX = 5;
const rlBuckets = new Map<string, number[]>();

export function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = (rlBuckets.get(ip) ?? []).filter(
    (t) => now - t < RL_WINDOW_MS,
  );
  if (bucket.length >= RL_MAX) {
    rlBuckets.set(ip, bucket);
    return false;
  }
  bucket.push(now);
  rlBuckets.set(ip, bucket);
  if (rlBuckets.size > 5000) {
    for (const [k, v] of rlBuckets) {
      const fresh = v.filter((t) => now - t < RL_WINDOW_MS);
      if (fresh.length === 0) rlBuckets.delete(k);
      else rlBuckets.set(k, fresh);
    }
  }
  return true;
}

export async function getClientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

export const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
      c
    ]!,
  );

export const emailLayout = (preview: string, body: string) => `<!DOCTYPE html>
<html lang="nb">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<title>Verkstedpakken</title>
</head>
<body style="margin:0;padding:0;background:#F2F7FF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#0C005A;-webkit-font-smoothing:antialiased;">
  <span style="display:none!important;visibility:hidden;font-size:0;color:transparent;line-height:0;max-height:0;overflow:hidden;mso-hide:all;">${preview}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F2F7FF;padding:48px 16px;">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;">
        <tr><td style="padding:0 4px 28px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
            <tr>
              <td style="background:#0C005A;color:#ffffff;font-weight:700;font-size:16px;width:32px;height:32px;text-align:center;vertical-align:middle;border-radius:8px;font-family:Helvetica,Arial,sans-serif;">V</td>
              <td style="padding-left:10px;font-family:Helvetica,Arial,sans-serif;font-weight:700;font-size:20px;letter-spacing:-0.01em;color:#0C005A;vertical-align:middle;">Verkstedpakken</td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="background:#ffffff;border:1px solid rgba(12,0,90,0.08);border-radius:20px;padding:40px 36px;box-shadow:0 1px 2px rgba(12,0,90,0.04),0 8px 24px rgba(12,0,90,0.05);">
          ${body}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

/** En rad i tabellen i e-posten. `value` må være escapet. */
export const row = (label: string, value: string) => `
    <tr>
      <td style="padding:14px 0;border-top:1px solid rgba(12,0,90,0.08);font-family:Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;color:rgba(12,0,90,0.55);text-transform:uppercase;letter-spacing:0.08em;width:150px;vertical-align:top;">${label}</td>
      <td style="padding:14px 0;border-top:1px solid rgba(12,0,90,0.08);font-family:Helvetica,Arial,sans-serif;font-size:15px;color:#0C005A;font-weight:500;">${value}</td>
    </tr>`;
