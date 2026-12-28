import { beforeEach, describe, expect, it, vi } from "vitest";

const NOKKEL = "ab".repeat(32);
const h = vi.hoisted(() => ({ send: vi.fn(), ip: 0 }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-real-ip": String(h.ip++) }) }));
vi.mock("resend", () => ({ Resend: class { emails = { send: h.send }; } }));
vi.mock("@/lib/tilbud-kryptert", async () => {
  const { createCipheriv, randomBytes } = await import("node:crypto");
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", Buffer.from("ab".repeat(32), "hex"), iv);
  const t = { firma: "Test & Bil AS", admin: 2, mekanikere: 5, adminListe: 1000, mekanikerListe: 500, adminArlig: 40, mekanikerManedlig: 10, fratrekkManeder: 3 };
  const d = Buffer.concat([c.update(JSON.stringify(t), "utf8"), c.final()]);
  return { TILBUD_KRYPTERT: [randomBytes(80).toString("base64"), Buffer.concat([iv, c.getAuthTag(), d]).toString("base64")] };
});
vi.stubEnv("RESEND_API_KEY", "test");
const { bestillTilbud } = await import("./bestillTilbud");

const kjor = (o: Record<string, string> = {}) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ nokkel: NOKKEL, binding: "2", betaling: "2", oppslag: "1", nettside: "0", bekreftet: "1", ...o })) f.set(k, v);
  return bestillTilbud({ success: false, error: "" }, f);
};
beforeEach(() => { h.send.mockReset().mockResolvedValue({ data: { id: "1" }, error: null }); });

describe("bestillTilbud", () => {
  it("sender valgene og summen til oss", async () => {
    expect(await kjor({ total: "1" })).toEqual({ success: true, error: "" });
    const m = h.send.mock.calls[0]![0];
    expect(m.to).toEqual(["x@verkstedpakken.no"]);
    expect(m.subject.replace(/\s/g, " ")).toBe("Bestilling: Test & Bil AS, 1 år, 29 370,- eks. mva");
    expect(m.html).toContain("Fratrekk 3 mnd oppsigelse i dagens program");
    expect(m.html).toContain("Test &amp; Bil AS");
  });
  it("avvist av Resend: kunden får ikke takk", async () => {
    h.send.mockResolvedValue({ data: null, error: { message: "nei" } });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await kjor()).success).toBe(false);
  });
  it("mangler eller ugyldig: sendes ikke", async () => {
    for (const o of [{ nokkel: "cd".repeat(32) } as Record<string, string>, { nokkel: "x" }, { bekreftet: "" }, { binding: "0" }, { binding: "7" }]) expect((await kjor(o)).success).toBe(false);
    await kjor({ company_website: "bot" });
    expect(h.send).not.toHaveBeenCalled();
  });
});
