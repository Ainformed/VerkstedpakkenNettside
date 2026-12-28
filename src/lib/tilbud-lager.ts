import { createDecipheriv } from "node:crypto";
import type { Tilbud } from "./tilbud";
import { TILBUD_KRYPTERT } from "./tilbud-kryptert";

/**
 * Tilbudene ligger kryptert (AES-256-GCM) fordi repoet er åpent. Nøkkelen er selve lenken, /tilbud/<64 hex-tegn>,
 * og finnes ikke i koden. Formatet er base64 av iv (12) + tag (16) + kryptert JSON.
 */
export function finnTilbud(nokkel: string, lager: readonly string[] = TILBUD_KRYPTERT): Tilbud | null {
  if (!/^[0-9a-f]{64}$/.test(nokkel)) return null;
  for (const kryptert of lager) {
    try {
      const b = Buffer.from(kryptert, "base64");
      const d = createDecipheriv("aes-256-gcm", Buffer.from(nokkel, "hex"), b.subarray(0, 12), { authTagLength: 16 });
      d.setAuthTag(b.subarray(12, 28));
      return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")) as Tilbud;
    } catch {
      // Feil nøkkel for dette tilbudet: prøv neste.
    }
  }
  return null;
}
