import { notFound } from "next/navigation";
import "../../[lang]/pris/pris.css";
import { finnTilbud } from "@/lib/tilbud-lager";
import TilbudKalkulator from "./TilbudKalkulator";

const STIL = `
.tilbud-antall { font-size: 18px; font-weight: 600; color: var(--ink); }
.page-pris-kalk .tilbud-valg .panel-total { height: 100%; }
.page-pris-kalk .phero-innhold { max-width: 1000px; }
.page-pris-kalk .tilbud-tillegg { margin-top: 18px; }
.tilbud-spart { margin-top: 8px; padding: 10px 16px; border-radius: 12px; background: #E7F2EC; color: #2F7D4E; font-size: 18px; font-weight: 600; text-align: center; }
.page-pris-kalk .tilbud-bestill { max-width: 460px; margin: 28px auto 64px; display: flex; flex-direction: column; }
.tilbud-bestill form { text-align: left; position: relative; display: flex; flex-direction: column; gap: 16px; }
.tilbud-bestill .btn { width: 100%; }
.page-pris-kalk .tilbud-bekreft { position: relative; display: flex; align-items: flex-start; gap: 12px; font-size: 16.5px; line-height: 1.5; color: var(--ink); cursor: pointer; }
.tilbud-bekreft input { position: absolute; left: 0; top: 1px; width: 22px; height: 22px; margin: 0; opacity: 0; cursor: inherit; }
.page-pris-kalk .tilbud-bekreft .valg-boks { margin-top: 1px; }
.page-pris-kalk .tilbud-bekreft input:checked + .valg-boks { background: var(--navy); border-color: var(--navy); }
.page-pris-kalk .tilbud-bekreft input:checked + .valg-boks::after { opacity: 1; }
.page-pris-kalk .tilbud-bekreft input:focus-visible + .valg-boks { outline: 2px solid var(--accent); outline-offset: 2px; }
.tilbud-bestill .btn:disabled { opacity: 0.45; cursor: not-allowed; }
.page-pris-kalk .kvitt-rad.kvitt-spart { height: auto; min-height: 44px; white-space: normal; line-height: 1.35; }
.kvitt-spart span:last-child { white-space: nowrap; }
.tilbud-tilleggspris { margin-left: auto; white-space: nowrap; }
.page-pris-kalk .tilbud-valg .kvitt-total { height: 60px; }
`;

export default async function TilbudSide({ params }: { params: Promise<{ nokkel: string }> }) {
  const { nokkel } = await params;
  const t = finnTilbud(nokkel);
  if (!t) notFound();
  return (
    <main>
      <style>{STIL}</style>
      <div className="page-pris-kalk">
        <section className="price-hero">
          <div className="phero-innhold">
            <h1 className="phero-title">Tilbud til {t.firma}</h1>
            <TilbudKalkulator t={t} nokkel={nokkel} />
          </div>
        </section>
      </div>
    </main>
  );
}
