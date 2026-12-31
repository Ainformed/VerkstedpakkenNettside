"use client";

import { useState } from "react";

import type { IntegrasjonerDict } from "@/i18n/dictionaries/nb";

type CatKey = keyof IntegrasjonerDict["categories"];
type IntegId = keyof IntegrasjonerDict["integrations"];

type Integration = {
  id: IntegId;
  name: string;
  cat: Exclude<CatKey, "alle">;
  logo?: { src: string; alt: string; className?: string };
  // Tekst ved siden av logoen, der logoen alene ikke sier hvilket produkt det er.
  logoSuffix?: string;
  logoText?: string;
  logoColor?: string;
  // Navnet under logoen, der logoen alene ikke er kjent nok (Nichlas 31.12.2026).
  showName?: boolean;
  status?: "underUtvikling";
};

const CATEGORIES: CatKey[] = ["alle", "regnskap", "betaling", "nokkelskap", "deler", "kjoretoy", "ki"];

const INTEGRATIONS: Integration[] = [
  {
    id: "fiken",
    name: "Fiken",
    cat: "regnskap",
    logo: { src: "/design/logos/fiken.svg", alt: "Fiken" },
  },
  {
    id: "poweroffice",
    name: "PowerOffice GO",
    cat: "regnskap",
    logo: { src: "/design/logos/poweroffice.png", alt: "PowerOffice GO", className: "logo-wide" },
  },
  {
    id: "tripletex",
    name: "Tripletex",
    cat: "regnskap",
    logo: { src: "/design/logos/tripletex.png", alt: "Tripletex" },
  },
  {
    id: "visma",
    name: "Visma eAccounting",
    cat: "regnskap",
    logo: { src: "/design/logos/visma-eaccounting.png", alt: "Visma eAccounting" },
  },
  {
    id: "vismabusinessnxt",
    name: "Visma Business NXT",
    cat: "regnskap",
    logo: { src: "/design/logos/visma-business-nxt.svg", alt: "Visma Business NXT" },
  },
  {
    // 22.11.2026: Visma Enterprise, med Vismas offisielle logo (Visma Enterprise har ingen egen logo).
    // 21.12.2026: «Enterprise» står ved siden av, ellers ser kortet bare ut som «Visma» (Nichlas).
    id: "vismaenterprise",
    name: "Visma Enterprise",
    cat: "regnskap",
    logo: { src: "/design/logos/visma-enterprise.svg", alt: "Visma", className: "logo-suffixed" },
    logoSuffix: "Enterprise",
  },
  {
    id: "24sevenoffice",
    name: "24SevenOffice",
    cat: "regnskap",
    logo: { src: "/design/logos/finago.png", alt: "24SevenOffice (Finago)" },
  },
  {
    id: "systima",
    name: "Systima",
    cat: "regnskap",
    logo: { src: "/design/logos/systima.png", alt: "Systima" },
  },
  {
    id: "conta",
    name: "Conta",
    cat: "regnskap",
    logo: { src: "/design/logos/conta.svg", alt: "Conta" },
  },
  {
    id: "unimicro",
    name: "Unimicro",
    cat: "regnskap",
    logo: { src: "/design/logos/unimicro.svg", alt: "Unimicro", className: "logo-wide" },
  },
  // Unimicro-plattformen under bankenes navn (Nichlas 27.10).
  {
    id: "dnbregnskap",
    name: "DNB Regnskap",
    cat: "regnskap",
    logo: { src: "/design/logos/dnb.svg", alt: "DNB", className: "logo-compact" },
  },
  {
    id: "sparebank1regnskap",
    name: "SpareBank 1 Regnskap",
    cat: "regnskap",
    logo: { src: "/design/logos/sparebank1.svg", alt: "SpareBank 1", className: "logo-compact" },
  },
  {
    id: "susoft",
    name: "Susoft",
    cat: "betaling",
    logo: { src: "/design/logos/susoft.png", alt: "Susoft", className: "logo-wide" },
  },
  {
    id: "vipps",
    name: "Vipps",
    cat: "betaling",
    logo: { src: "/design/logos/vipps.png", alt: "Vipps", className: "logo-wide" },
  },
  {
    id: "spense",
    name: "Spense",
    cat: "betaling",
    logo: { src: "/design/logos/spense.png", alt: "Spense", className: "logo-compact" },
  },
  {
    id: "sharebox",
    name: "Sharebox",
    cat: "nokkelskap",
    logo: { src: "/design/logos/sharebox.png", alt: "Sharebox", className: "logo-suffixed" },
  },
  {
    id: "bilxtra",
    name: "BilXtra",
    cat: "deler",
    logo: { src: "/design/logos/bilxtra.svg", alt: "BilXtra", className: "logo-wide" },
  },
  {
    id: "meca",
    name: "MECA",
    cat: "deler",
    logo: { src: "/design/logos/meca.png", alt: "MECA" },
  },
  {
    id: "meko",
    name: "MEKO",
    cat: "deler",
    logo: { src: "/design/logos/meko.png", alt: "MEKO", className: "logo-wide" },
  },
  {
    id: "flak",
    name: "Flak",
    cat: "deler",
    logo: { src: "/design/logos/flak.png", alt: "Flak", className: "logo-compact" },
  },
  {
    id: "romnes",
    name: "Romnes",
    cat: "deler",
    logo: { src: "/design/logos/romnes.png", alt: "Romnes", className: "logo-wide" },
  },
  {
    id: "tpro",
    name: "T-PRO",
    cat: "deler",
    logo: { src: "/design/logos/t-pro.png", alt: "T-PRO" },
  },
  {
    id: "bildeler",
    name: "Bildeler.no",
    cat: "deler",
    logo: { src: "/design/logos/bildeler.svg", alt: "Bildeler.no", className: "logo-compact" },
  },
  {
    id: "nbk",
    name: "Norsk Bildelkatalog",
    cat: "deler",
    logo: { src: "/design/logos/norskbildelkatalog.png", alt: "", className: "logo-compact" },
    showName: true,
  },
  {
    id: "gsbildeler",
    name: "GS Bildeler",
    cat: "deler",
    logo: { src: "/design/logos/gs-bildeler.png", alt: "GS Bildeler" },
  },
  {
    id: "vegvesen",
    name: "Statens vegvesen",
    cat: "kjoretoy",
    logo: { src: "/design/logos/statens-vegvesen.png", alt: "Statens vegvesen", className: "logo-tall" },
  },
  {
    id: "haynespro",
    name: "HaynesPro",
    cat: "kjoretoy",
    logo: { src: "/design/logos/haynespro.png", alt: "HaynesPro", className: "logo-compact" },
  },
  {
    id: "macsdata",
    name: "macsData",
    cat: "kjoretoy",
    logo: { src: "/design/logos/macsdata.svg", alt: "macsData fra Hella Gutmann", className: "logo-wide" },
  },
  {
    id: "autodata",
    name: "Autodata",
    cat: "kjoretoy",
    logo: { src: "/design/logos/autodata.svg", alt: "Autodata", className: "logo-wide" },
    status: "underUtvikling",
  },
  {
    id: "autofrontal",
    name: "AutoFrontal",
    cat: "kjoretoy",
    logo: { src: "/design/logos/autofrontal.png", alt: "AutoFrontal", className: "logo-compact" },
  },
  {
    id: "bus",
    name: "BUS",
    cat: "kjoretoy",
    logo: { src: "/design/logos/bus.png", alt: "B.U.S." },
  },
  {
    id: "pkkhuset",
    name: "PKK Huset",
    cat: "kjoretoy",
    logo: { src: "/design/logos/pkkhuset.png", alt: "PKK Huset" },
  },
  {
    id: "euromek",
    name: "EuroMek",
    cat: "kjoretoy",
    logo: { src: "/design/logos/euromek.png", alt: "EuroMek" },
  },
  {
    id: "claude",
    name: "Claude",
    cat: "ki",
    logo: { src: "/design/logos/claude.svg", alt: "" },
    showName: true,
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    cat: "ki",
    logo: { src: "/design/logos/chatgpt.png", alt: "" },
    showName: true,
  },
];

export default function IntegrationCatalog({ t }: { t: IntegrasjonerDict }) {
  const [active, setActive] = useState<CatKey>("alle");

  const visible = INTEGRATIONS.filter(
    (i) => active === "alle" || i.cat === active,
  );

  return (
    <section className="page-sec" style={{ paddingTop: "30px" }}>
      <div className="page-wrap">
        <div className="cat-chips" id="catChips">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className="cat-chip"
              aria-pressed={active === c}
              onClick={() => setActive(c)}
            >
              {t.categories[c]}
            </button>
          ))}
        </div>

        <div className="integ-cards" id="integCards">
          {visible.map((card) => (
            <div className="integ-card" key={card.name} data-cat={card.cat}>
              <div className="ic-logo">
                {card.logo ? (
                  <>
                    <img
                      src={card.logo.src}
                      alt={card.logo.alt}
                      className={card.logo.className}
                    />
                    {card.logoSuffix && <span className="ic-logo-suffix">{card.logoSuffix}</span>}
                  </>
                ) : (
                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: "24px",
                      letterSpacing: "-0.5px",
                      color: card.logoColor ?? "var(--ink)",
                    }}
                  >
                    {card.logoText}
                  </span>
                )}
              </div>
              <span className="ic-cat">{t.categories[card.cat]}</span>
              {/* 22.11.2026: Henrik «Droppe navnene under»: logoen viser navnet. Unntak: showName. */}
              {card.showName && (
                <div className="ic-title">
                  <h3>{card.name}</h3>
                </div>
              )}
              {card.status && <span className="ic-soon">{t[card.status]}</span>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
