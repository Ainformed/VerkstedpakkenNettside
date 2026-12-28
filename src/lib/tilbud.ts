import { ADMIN_TRINN, BETALING_MANEDER, NETTSIDE_PRIS, OPPSLAG_PRIS, hardtMellomrom, rabattProsent, type Trinn } from "./pricing";

/** Et tilbud til én kunde, med låst antall lisenser. Regnestykket er rent, så skjermen og serveren regner likt. */
export type Tilbud = {
  firma: string;
  admin: number;
  mekanikere: number;
  adminListe: number;
  mekanikerListe: number;
  /** Rabatt i prosent på admin ved årlig binding og betaling. */
  adminArlig: number;
  /** Rabatt i prosent på mekaniker uten binding, betalt per måned. */
  mekanikerManedlig: number;
  /** Fratrekk for oppsigelsestid i dagens program: måneder av 12, bare av lisensene. */
  fratrekkManeder: number;
};

/** Admin uten mengderabatt, som på prissiden. Kortet viser rabatten mot denne. */
export const ADMIN_START = ADMIN_TRINN[0]!.pris;

export const BINDING = ["1 måned", "6 måneder", "1 år"] as const;
export const BETALING = ["Betal per mnd", "Betal for 6 måneder", "Betal for 1 år"] as const;

const ore = (n: number) => Math.round(n * 100) / 100;

export function regnUt(t: Tilbud, binding: Trinn, betaling: Trinn, oppslag: boolean, nettside: boolean) {
  const vanlig = rabattProsent(binding, betaling);
  const adminSats = binding === 2 && betaling === 2 ? t.adminArlig : vanlig;
  const mekRabatt = binding === 0 ? t.mekanikerManedlig : vanlig;
  const maneder = BETALING_MANEDER[betaling];
  const perAdmin = ore((t.adminListe * (100 - adminSats)) / 100);
  const perMek = ore((t.mekanikerListe * (100 - mekRabatt)) / 100);
  const admin = ore(perAdmin * t.admin * maneder);
  const mek = ore(perMek * t.mekanikere * maneder);
  const fratrekk = ore(((admin + mek) * t.fratrekkManeder) / 12);
  const oppslagSum = oppslag ? OPPSLAG_PRIS * maneder : 0;
  const nettsideSum = nettside ? NETTSIDE_PRIS * maneder : 0;
  const full = (t.admin * t.adminListe + t.mekanikere * t.mekanikerListe) * 12;
  return {
    /** Mot ADMIN_START, nærmeste halve prosent (som prissiden). */
    adminRabatt: Math.round((1 - perAdmin / ADMIN_START) * 200) / 2,
    mekRabatt, maneder, perAdmin, perMek, admin, mek, fratrekk, oppslagSum, nettsideSum,
    total: ore(admin + mek - fratrekk + oppslagSum + nettsideSum),
    /** Spart i året mot full pris, før fratrekket. */
    spartIAret: ore(full - ((admin + mek) * 12) / maneder),
  };
}

/** Teksten på fratrekket, på skjermen og i e-posten. */
export const fratrekkTekst = (t: Tilbud) => `Fratrekk ${t.fratrekkManeder} mnd oppsigelse i dagens program`;

/** «7 536,25» når det er øre, ellers «4 380,-». */
export function kr(n: number): string {
  const hel = Number.isInteger(n);
  const tall = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: hel ? 0 : 2, maximumFractionDigits: 2 }).format(n);
  return hardtMellomrom(tall) + (hel ? ",-" : "");
}
