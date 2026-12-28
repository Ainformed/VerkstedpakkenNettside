"use server";

import { erGyldigKombinasjon, type Trinn } from "@/lib/pricing";
import { checkRateLimit, emailLayout, escape, getClientIp, resend, row } from "@/lib/skjema-epost";
import { BETALING, BINDING, kr, regnUt } from "@/lib/tilbud";
import { finnTilbud } from "@/lib/tilbud-lager";

export type BestillState = { success: boolean; error: string };

const feil = (error: string): BestillState => ({ success: false, error });

function trinn(v: FormDataEntryValue | null): Trinn | null {
  return v === "0" ? 0 : v === "1" ? 1 : v === "2" ? 2 : null;
}

export async function bestillTilbud(_prev: BestillState, formData: FormData): Promise<BestillState> {
  // Skjult felt: boter fyller det ut, mennesker ser det ikke.
  if (String(formData.get("company_website") ?? "").trim() !== "") return { success: true, error: "" };
  if (!checkRateLimit(await getClientIp())) return feil("Vent et minutt og prøv igjen.");

  const t = finnTilbud(String(formData.get("nokkel") ?? ""));
  if (!t) return feil("Tilbudet gjelder ikke lenger. Ta kontakt på x@verkstedpakken.no.");
  const firma = escape(t.firma);

  const binding = trinn(formData.get("binding"));
  const betaling = trinn(formData.get("betaling"));
  if (binding === null || betaling === null || !erGyldigKombinasjon(binding, betaling)) {
    return feil("Velg bindingstid og betaling på nytt.");
  }
  if (formData.get("bekreftet") !== "1") return feil("Huk av for å bekrefte bestillingen.");
  const oppslag = formData.get("oppslag") === "1";
  const nettside = formData.get("nettside") === "1";
  // Summen regnes her, aldri fra nettleseren.
  const p = regnUt(t, binding, betaling, oppslag, nettside);
  const mnd = p.maneder > 1 ? ` × ${p.maneder} mnd` : "";

  const body = `
    <h1 style="font-family:Helvetica,Arial,sans-serif;font-size:24px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;margin:0 0 24px;color:#0C005A;">Bestilling fra ${firma}</h1>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      ${row("Kunde", firma)}
      ${row("Bindingstid", BINDING[binding])}
      ${row("Betaling", BETALING[betaling])}
      ${row("Admin", `${t.admin} × ${kr(p.perAdmin)}${mnd} = ${kr(p.admin)}`)}
      ${row("Mekaniker", `${t.mekanikere} × ${kr(p.perMek)}${mnd} = ${kr(p.mek)}`)}
      ${row("Kjøretøyoppslag", oppslag ? kr(p.oppslagSum) : "Nei")}
      ${row("Nettside med bookingportal", nettside ? kr(p.nettsideSum) : "Nei")}
      ${row(`Fratrekk ${escape(t.fratrekkNavn)}, ${t.fratrekkManeder} måneder`, `−${kr(p.fratrekk)}`)}
      ${row("Bekreftet", "Ja, huket av")}
      ${row("Sum eks. mva", `<b>${kr(p.total)}</b>`)}
    </table>`;

  const klarteIkke = "Bestillingen ble ikke sendt. Prøv igjen, eller send en e-post til x@verkstedpakken.no.";
  if (!resend) {
    console.error("Resend er ikke satt opp: bestillingen ble ikke sendt.");
    return feil(klarteIkke);
  }
  try {
    // Resend kaster ikke når sendingen avvises, den svarer med `error`.
    const { error } = await resend.emails.send({
      from: "Verkstedpakken <x@verkstedpakken.no>",
      to: ["x@verkstedpakken.no"],
      subject: `Bestilling: ${t.firma}, ${BINDING[binding]}, ${kr(p.total)} eks. mva`,
      html: emailLayout(`Bestilling fra ${firma}`, body),
    });
    if (error) throw new Error(error.message);
    return { success: true, error: "" };
  } catch (e) {
    console.error("Bestillingen ble ikke sendt:", e);
    return feil(klarteIkke);
  }
}
