"use client";

import { startTransition, useActionState, useState } from "react";
import { bestillTilbud, type BestillState } from "@/app/actions/bestillTilbud";
import { NETTSIDE_PRIS, OPPSLAG_PRIS, erGyldigKombinasjon, formaterProsent, type Trinn } from "@/lib/pricing";
import { BETALING, BINDING, kr, regnUt, type Tilbud } from "@/lib/tilbud";

const TRINN: readonly Trinn[] = [0, 1, 2];

function Kort({ navn, antall, liste, pris, rabatt, per, klasse }: {
  navn: string; antall: string; liste: number; pris: number; rabatt: number; per: string; klasse: string;
}) {
  return (
    <div className={`pkort ${klasse}`}>
      <p className="pkort-navn">{navn}</p>
      <p className="pkort-pris">
        <span className="pkort-gammel">
          {rabatt > 0 ? (
            <>
              <s>{kr(liste)}</s>
              <span className="pkort-merke">−{formaterProsent(rabatt, "nb-NO")} %</span>
            </>
          ) : null}
        </span>
        <b>{kr(pris)}</b> <span className="pkort-per">{per}</span>
      </p>
      <p className="tilbud-antall">{antall}</p>
    </div>
  );
}

export default function TilbudKalkulator({ t, nokkel }: { t: Tilbud; nokkel: string }) {
  const [binding, setBinding] = useState<Trinn>(0);
  const [betaling, setBetaling] = useState<Trinn>(0);
  const [oppslag, setOppslag] = useState(true);
  const [nettside, setNettside] = useState(false);
  const [aapen, setAapen] = useState(false);
  // Bekreftelsen gjelder akkurat det som var valgt; endres valgene, må den hukes av på nytt.
  const [bekreftet, setBekreftet] = useState("");
  const [svar, send, sender] = useActionState<BestillState, FormData>(bestillTilbud, { success: false, error: "" });
  const p = regnUt(t, binding, betaling, oppslag, nettside);
  const valgt = [binding, betaling, oppslag, nettside].join();
  const mnd = p.maneder > 1 ? ` × ${p.maneder} mnd` : "";

  const valg = (tittel: string, navn: string, tekster: readonly string[], valgt: Trinn, sett: (i: Trinn) => void, gyldig: (i: Trinn) => boolean) => (
    <div className="valg-gruppe" role="radiogroup" aria-label={tittel}>
      <span className="valg-tittel">{tittel}</span>
      {TRINN.map((i) => (
        <label className="valg" key={i}>
          <input type="radio" name={navn} checked={valgt === i} disabled={!gyldig(i)} onChange={() => sett(i)} />
          <span className="valg-boks" aria-hidden="true" />
          <span className="valg-tekst">{tekster[i]}</span>
        </label>
      ))}
    </div>
  );
  const tillegg = (tekst: string, pris: number, paa: boolean, sett: (v: boolean) => void) => (
    <label className="valg">
      <input type="checkbox" checked={paa} onChange={(e) => sett(e.target.checked)} />
      <span className="valg-boks" aria-hidden="true" />
      <span className="valg-tekst">{tekst}</span>
      <span className="tilbud-tilleggspris">{kr(pris)}/mnd</span>
    </label>
  );
  const rad = (tekst: string, belop: string, klasse = "") => (
    <div className={`kvitt-rad ${klasse}`}><span>{tekst}</span><span>{belop}</span></div>
  );

  return (
    <>
      <div className="pris-panel">
        <div className="pkort-rad">
          <Kort klasse="pkort-admin" navn="Admin / kundemottaker" antall={`${t.admin} lisenser`} liste={t.adminListe} pris={p.perAdmin} rabatt={p.adminRabatt} per="per bruker/mnd" />
          <Kort klasse="pkort-mek" navn="Mekaniker" antall={`${t.mekanikere} lisenser`} liste={t.mekanikerListe} pris={p.perMek} rabatt={p.mekRabatt} per="per mekaniker/mnd" />
        </div>
        <div className="panel-topp tilbud-valg">
          <div>
            <div className="valg-rad">
              {valg("Bindingstid", "binding", BINDING, binding, setBinding, (i) => erGyldigKombinasjon(i, betaling))}
              {valg("Betalingsfrekvens", "betaling", BETALING, betaling, setBetaling, (i) => erGyldigKombinasjon(binding, i))}
            </div>
            <div className="valg-gruppe tilbud-tillegg" role="group" aria-label="Tillegg">
              <span className="valg-tittel">Tillegg</span>
              {tillegg("Kjøretøyoppslag", OPPSLAG_PRIS, oppslag, setOppslag)}
              {tillegg("Nettside med bookingportal", NETTSIDE_PRIS, nettside, setNettside)}
            </div>
          </div>
          <div className="panel-total" aria-live="polite">
            <div className="kvitt-rader">
              {rad(`${t.admin} admin × ${kr(p.perAdmin)}${mnd}`, kr(p.admin))}
              {rad(`${t.mekanikere} mekanikere × ${kr(p.perMek)}${mnd}`, kr(p.mek))}
              {oppslag ? rad(`Kjøretøyoppslag${mnd}`, kr(p.oppslagSum)) : null}
              {nettside ? rad(`Nettside${mnd}`, kr(p.nettsideSum)) : null}
              {rad(`Fratrekk ${t.fratrekkNavn}, ${t.fratrekkManeder} måneder`, `−${kr(p.fratrekk)}`, "kvitt-spart")}
            </div>
            <div className="kvitt-total">
              <span className="kvitt-total-navn">{BETALING[betaling]}</span>
              <div className="amt-rad">
                <div className="amt">{kr(p.total)}</div>
                <span className="amt-mva">eks. mva</span>
              </div>
            </div>
            <p className="tilbud-spart">
              Du sparer <b>{kr(p.spartIAret)}</b> i året
            </p>
          </div>
        </div>
      </div>
      <div className="tilbud-bestill" aria-live="polite">
        {svar.success ? (
          <p className="tilbud-takk">Takk! Vi har fått bestillingen og tar kontakt.</p>
        ) : !aapen ? (
          <button type="button" className="btn btn-primary btn-lg" onClick={() => setAapen(true)}>Bestill</button>
        ) : (
          <form
            onSubmit={(e) => {
              // Ikke `action`: den tømmer skjemaet når sendingen feiler.
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              startTransition(() => send(data));
            }}
          >
            <input type="text" name="company_website" className="tak-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <input type="hidden" name="nokkel" value={nokkel} />
            <input type="hidden" name="binding" value={binding} />
            <input type="hidden" name="betaling" value={betaling} />
            <input type="hidden" name="oppslag" value={oppslag ? "1" : "0"} />
            <input type="hidden" name="nettside" value={nettside ? "1" : "0"} />
            <label className="tilbud-bekreft">
              <input type="checkbox" name="bekreftet" value="1" required checked={bekreftet === valgt} onChange={(e) => setBekreftet(e.target.checked ? valgt : "")} />
              <span className="valg-boks" aria-hidden="true" />
              <span>
                Jeg bekrefter bestillingen for {t.firma}: {BINDING[binding]} bindingstid, {BETALING[betaling].toLowerCase()}, {kr(p.total)} eks. mva.
              </span>
            </label>
            <button type="submit" className="btn btn-primary btn-lg" disabled={sender || bekreftet !== valgt}>
              {sender ? "Sender …" : "Send bestilling"}
            </button>
            {svar.error ? <p className="tilbud-feil">{svar.error}</p> : null}
          </form>
        )}
      </div>
    </>
  );
}
