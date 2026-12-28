"use server";

import { BETALING_MANEDER, BINDING_MANEDER } from "@/lib/pricing";
import { checkRateLimit, emailLayout, escape, getClientIp, resend, row } from "@/lib/skjema-epost";

/** Feil returneres som kode; klienten slår opp tekst i sin ordbok. */
export type StorverkstedError = "" | "rate_limit" | "count" | "contact" | "generic";
export type StorverkstedState = {
  success: boolean;
  error: StorverkstedError;
};

const internEpost = (data: {
  kontakt: string;
  antall: string;
  kommentar: string;
  antallAdmin: string;
  antallMekanikere: string;
  valg: string;
}) => {
  const body = `
    <h1 style="font-family:Helvetica,Arial,sans-serif;font-size:24px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;margin:0 0 8px;color:#0C005A;">Storverksted-lead fra prissiden</h1>
    <p style="margin:0 0 24px;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:rgba(12,0,90,0.72);">
      Noen traff taket i priskalkulatoren og vil bli kontaktet om et tilbud.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      ${row("Kontakt", escape(data.kontakt))}
      ${row("Antall personer", escape(data.antall))}
      ${data.kommentar ? row("Kommentar", escape(data.kommentar)) : ""}
      ${row("Kalkulatoren sto på", escape(`${data.antallAdmin} admin + ${data.antallMekanikere} mekanikere`))}
      ${data.valg ? row("Valgt i kalkulatoren", escape(data.valg)) : ""}
    </table>
  `;
  return emailLayout("Storverksted-lead fra prissiden", body);
};

const MAX_LEN = { kontakt: 120, antall: 8, kommentar: 1000 } as const;

// Bindingstid og betaling kommer som måneder (1, 6 eller 12, fra BINDING_MANEDER og BETALING_MANEDER i pricing.ts)
const PERIODE_NAVN: Record<string, string> = Object.fromEntries(
  BINDING_MANEDER.map((m, i) => [String(m), ["1 måned", "6 måneder", "1 år"][i]!]),
);
const BETALING_NAVN: Record<string, string> = Object.fromEntries(
  BETALING_MANEDER.map((m, i) => [String(m), ["for 1 måned", "for 6 måneder", "for 1 år"][i]!]),
);
const TILLEGG_NAVN: Record<string, string> = {
  nettside: "nettside",
  oppslag: "kjøretøyoppslag",
  haynes: "HaynesPro",
  hella: "macsData av Hella Gutmann",
};

/** Binding, betaling, tillegg og rabattkode fra kalkulatoren som én linje i e-posten (tomt når ingenting er valgt). */
function valgFraSkjema(formData: FormData): string {
  const tekst = (navn: string) => String(formData.get(navn) ?? "").slice(0, 80);
  const deler: string[] = [];
  const binding = PERIODE_NAVN[tekst("binding")];
  const betaling = BETALING_NAVN[tekst("betaling")];
  if (binding && binding !== "1 måned") deler.push(`binding ${binding}`);
  if (betaling && betaling !== "for 1 måned") deler.push(`betaling ${betaling}`);
  const tillegg = tekst("tillegg")
    .split(",")
    .map((t) => TILLEGG_NAVN[t.trim()])
    .filter(Boolean);
  if (tillegg.length) deler.push(`tillegg: ${tillegg.join(", ")}`);
  const kode = tekst("kode").toUpperCase().replace(/[^A-Z0-9ÆØÅ_-]/g, "").slice(0, 40);
  if (kode) deler.push(`rabattkode ${kode}`);
  return deler.join("; ");
}

const EPOST_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function submitStorverksted(
  _prev: StorverkstedState,
  formData: FormData,
): Promise<StorverkstedState> {
  // 1. Honeypot — boter fyller det, mennesker ser det ikke.
  const honeypot = (formData.get("company_website") as string) ?? "";
  if (honeypot.trim() !== "") {
    return { success: true, error: "" };
  }

  // 2. Tidsgate — avvis innsendinger raskere enn 3 sekunder etter lasting.
  const loadedAt = Number(formData.get("form_loaded_at"));
  if (
    !Number.isFinite(loadedAt) ||
    Date.now() - loadedAt < 3000 ||
    Date.now() - loadedAt > 60 * 60 * 1000
  ) {
    return { success: true, error: "" };
  }

  // 3. Rate limit per IP.
  const ip = await getClientIp();
  if (!checkRateLimit(ip)) {
    return {
      success: false,
      error: "rate_limit",
    };
  }

  const kontakt = ((formData.get("kontakt") as string) ?? "")
    .slice(0, MAX_LEN.kontakt)
    .trim();
  const antallRaa = ((formData.get("antall") as string) ?? "")
    .slice(0, MAX_LEN.antall)
    .trim();
  const kommentar = ((formData.get("kommentar") as string) ?? "")
    .slice(0, MAX_LEN.kommentar)
    .trim();
  const antallAdmin = ((formData.get("antall_admin") as string) ?? "").slice(
    0,
    4,
  );
  const antallMekanikere = (
    (formData.get("antall_mekanikere") as string) ?? ""
  ).slice(0, 4);

  const valg = valgFraSkjema(formData);

  const antall = Number(antallRaa.replace(/\s/g, ""));
  if (!Number.isFinite(antall) || antall < 1 || antall > 10000) {
    return { success: false, error: "count" };
  }

  // Kontakt skal være e-post eller et telefonnummer (minst 8 sifre).
  const erEpost = EPOST_RE.test(kontakt);
  const erTelefon = (kontakt.match(/\d/g) ?? []).length >= 8;
  if (!kontakt || (!erEpost && !erTelefon)) {
    return {
      success: false,
      error: "contact",
    };
  }

  if (!resend) {
    console.error("Resend not configured — cannot send storverksted lead.");
    return {
      success: false,
      error: "generic",
    };
  }

  try {
    await resend.emails.send({
      from: "Verkstedpakken <x@verkstedpakken.no>",
      to: ["x@verkstedpakken.no"],
      ...(erEpost ? { replyTo: kontakt } : {}),
      subject: `Storverksted-lead — ${antall} personer`,
      html: internEpost({
        kontakt,
        antall: String(antall),
        kommentar,
        antallAdmin,
        antallMekanikere,
        valg,
      }),
    });
    return { success: true, error: "" };
  } catch (e) {
    console.error("Failed to send storverksted lead:", e);
    return {
      success: false,
      error: "generic",
    };
  }
}
