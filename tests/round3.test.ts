import { describe, expect, it } from "vitest";
import { analyzeReply, analyzeRequest, applyReply, fieldState } from "../src/lib/analyze";
import { verifyQuote } from "../src/lib/quoteLock";
import { SAMPLES } from "../src/lib/samples";
import { makeShareUrl, readShareHash } from "../src/lib/share";

describe("Devanagari Hindi", () => {
  const s = SAMPLES.find((x) => x.id === "hindi")!;
  const a = analyzeRequest(s.request);
  it("detects the deliverable and purpose", () => {
    expect(a.projectType).toBe("website");
    expect(a.items.find((i) => i.field === "deliverable")?.label).toContain("मिठाई की दुकान");
  });
  it("flags Hindi vague words", () => {
    const vals = a.items.filter((i) => i.status === "unclear").map((i) => i.value);
    expect(vals).toEqual(expect.arrayContaining(["जल्दी", "सुंदर"]));
    expect(fieldState(a.items, "budget")).toBe("unclear"); // "लगभग 20 हज़ार"
  });
  it("runs the reply loop in Hindi", () => {
    const r = analyzeReply(a, s.reply);
    expect(fieldState(applyReply(a, r).items, "deadline")).toBe("confirmed");
    expect(r.newScope.map((i) => i.label)).toContain("Blog");
  });
  it("every Hindi quote passes Quote-Lock", () => {
    for (const i of a.items.filter((x) => x.quote)) expect(verifyQuote(s.request, i.quote).ok).toBe(true);
  });
  it("handles mixed Roman + Devanagari text", () => {
    const m = analyzeRequest("Bhai website chahiye jisme मेनू और ऑनलाइन ऑर्डर ho, budget 25k, 10 din me");
    expect(m.items.some((i) => i.featureId === "menu")).toBe(true);
    expect(fieldState(m.items, "budget")).toBe("confirmed");
  });
});

describe("Round 3 reliability fixes", () => {
  it("understands common typos of 'website'", () => {
    expect(analyzeRequest("bro ek webiste chahiye").projectType).toBe("website");
  });
  it("reads 'Instagram post size' as a format, not a second deliverable", () => {
    const a = analyzeRequest("Diwali offer poster chahiye Instagram post size me, kal tak");
    expect(a.items.some((i) => i.label.startsWith("Also:"))).toBe(false);
    expect(fieldState(a.items, "formats")).toBe("confirmed");
  });
  it("treats 'free if possible' as an unclear budget", () => {
    expect(fieldState(analyzeRequest("Need a site, no budget, do it free if possible").items, "budget")).toBe("unclear");
  });
  it("keeps a deliverable when the client also supplies material in the same sentence", () => {
    const a = analyzeRequest("Please edit a 2 minute YouTube video from our raw footage");
    expect(a.projectType).toBe("video");
    expect(fieldState(a.items, "content")).toBe("confirmed");
  });
  it("still treats 'Logo humare paas hai' as material, not a logo job", () => {
    const a = analyzeRequest(SAMPLES[0].request);
    expect(a.items.some((i) => i.field === "deliverable" && /logo/i.test(i.label))).toBe(false);
  });
  it("never confirms anything for text that is not a request", () => {
    const a = analyzeRequest("hello bhai kaise ho");
    expect(a.items.every((i) => i.status === "missing")).toBe(true);
  });
  it("copes with very long input without crashing", () => {
    const a = analyzeRequest("Need a website for my shop. ".repeat(400));
    expect(a.request.length).toBeLessThanOrEqual(5000);
    expect(a.projectType).toBe("website");
  });
});

describe("Share link", () => {
  it("round-trips request, type and reply (incl. Hindi)", () => {
    const url = makeShareUrl("https://x.test/app/", { q: SAMPLES[3].request, t: "website", r: SAMPLES[3].reply }, false);
    const p = readShareHash(new URL(url).hash)!;
    expect(p.q).toBe(SAMPLES[3].request);
    expect(p.r).toBe(SAMPLES[3].reply);
    expect(p.t).toBe("website");
  });
  it("can hide phone numbers and emails", () => {
    const url = makeShareUrl("https://x.test/", { q: "Call 98765 43210 or ravi@shop.in for the website" }, true);
    const p = readShareHash(new URL(url).hash)!;
    expect(p.q).not.toContain("98765");
    expect(p.q).not.toContain("ravi@shop.in");
  });
  it("ignores broken links safely", () => {
    expect(readShareHash("#r=@@@")).toBeNull();
    expect(readShareHash("#nothing")).toBeNull();
  });
});

describe("repeated words", () => {
  it("counts a vague word said twice as one point", () => {
    const a = analyzeRequest("We need a website for our gym. Need the site jaldi, jaldi please.");
    expect(a.items.filter((i) => i.label === 'Deadline: "jaldi"')).toHaveLength(1);
  });
  it("keeps a long repeated message to one item per point", () => {
    const one = "Hi bhai, meri bakery ke liye ek modern website banani hai jaldi. Online order bhi lena hai aur menu dikhana hai. Budget 15k ke around hai. ";
    const a = analyzeRequest(one.repeat(30));
    const b = analyzeRequest(one);
    expect(a.items.map((i) => i.label)).toEqual(b.items.map((i) => i.label));
  });
  it("hero card numbers match the engine", () => {
    const a = analyzeRequest("Hi bhai, meri bakery ke liye ek modern website banani hai jaldi. Online order bhi lena hai aur menu dikhana hai. Budget 15k ke around hai.");
    const n = (s: string) => a.items.filter((i) => i.status === s).length;
    expect([a.score.value, n("confirmed"), n("unclear"), n("missing")]).toEqual([11, 2, 4, 4]);
    expect(a.questions.filter((q) => q.include)).toHaveLength(7);
  });
});
