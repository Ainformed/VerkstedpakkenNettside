import { describe, expect, it } from "vitest";
import { regnUt, type Tilbud } from "./tilbud";

const t: Tilbud = { firma: "Test", admin: 4, mekanikere: 5, adminListe: 1095, mekanikerListe: 500, adminArlig: 40, mekanikerManedlig: 10, fratrekkManeder: 3 };

describe("tilbud", () => {
  it("mengderabatten på admin vises mot 1 295, uten at prisen endres", () => {
    const p = regnUt(t, 0, 0, false, false);
    expect([p.perAdmin, p.adminRabatt]).toEqual([1095, 15.5]);
    expect(p.total).toBe((4 * 1095 + 5 * 450) * 0.75);
  });
});
