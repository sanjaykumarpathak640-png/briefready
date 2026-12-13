import type { FieldId } from "./types";

export type VagueKind = "style" | "reference" | "time" | "budget" | "scope" | "quality" | "pages" | "revisions";

export interface VagueRule {
  kind: VagueKind;
  field: FieldId;
  re: RegExp;
  reason: (t: string) => string;
}

/**
 * Desi Vague-Radar: words that sound clear but settle nothing.
 * English, Hindi and Hinglish (Roman script), with common spelling variants.
 */
const HB = "(?<![\\p{L}\\p{M}])";
const HE = "(?![\\p{L}\\p{M}])";
const hi = (words: string) => new RegExp(`${HB}(?:${words})${HE}`, "gu");

export const VAGUE: VagueRule[] = [
  {
    kind: "quality",
    field: "done",
    re: /\b(?:user[- ]friendly|easy to use|easy to manage|fast[- ]loading|loads? fast|seo[- ]friendly|secure|scalable|smooth|high[- ]quality|best quality|top quality|bug[- ]free)\b/gi,
    reason: (t) => `"${t}" has no measurable target, so nobody can check when it is met.`,
  },
  {
    kind: "time",
    field: "deadline",
    re: /\b(?:asap|a\.s\.a\.p|as soon as possible|urgent(?:ly)?|quick(?:ly)?|fast|soon|jaldi(?: se| jaldi)?|jldi|jaldii|turant|immediately|right away|abhi ke abhi|in a few days|few days(?: me| mein)?|kuch din(?:o)?(?: me| mein)?|short time)\b/gi,
    reason: (t) => `"${t}" does not give a date.`,
  },
  {
    kind: "style",
    field: "style",
    re: /\b(?:modern|simple|clean|minimal(?:ist|istic)?|attractive|premium(?: look| feel)?|professional(?: look| looking)?|stylish|sleek|cool|beautiful|sundar|fancy|eye[- ]catching|trendy|classy|elegant|aesthetic|unique|creative|catchy|amazing|awesome|zabardast|mast|world[- ]class|top[- ]class|next[- ]level|cinematic|filmy|vibrant|bold|cute|funky|grand|luxury|luxurious|royal|(?:achh?a|accha|badh?iya)\s+(?:look|design|dikhn[ae]|dikhe|lage|lagna))\b/gi,
    reason: (t) => `"${t}" means different things to different people.`,
  },
  {
    kind: "reference",
    field: "style",
    re: /\b(?:like|similar to|same as)\s+(?:the\s+)?(?:amazon|flipkart|zomato|swiggy|apple|nike|netflix|instagram|uber|ola|airbnb|myntra|meesho|zepto|blinkit|paytm|phonepe|byju'?s|unacademy|physics wallah|pw|spotify|youtube|google)\b|\b(?:amazon|flipkart|zomato|swiggy|apple|nike|netflix|instagram|uber|ola|airbnb|myntra|meesho|zepto|blinkit|paytm|phonepe|byju'?s|unacademy|physics wallah|pw|spotify|youtube|google)\s+(?:jaisa|jaisi|jaise|type ka|type ki|type)\b|\b(?:like|similar to|same as)\s+(?:[A-Z][\w.]*[a-z][\w.]*)(?:\s[A-Z][\w.]+)?|\b[A-Z][\w.]+\s+(?:jaisa|jaisi|jaise)\b/g,
    reason: (t) => `"${t}" names a reference but not which part of it to copy: the look, the features, or both.`,
  },
  {
    kind: "scope",
    field: "features",
    re: /\b(?:everything|sab kuch|all (?:the )?features|basic(?: features| website| app| site)?|fully featured|full[- ]fledged|complete (?:website|app|solution)|etc|and so on|wagai?ra|vagai?ra|normal(?: website| app| site)|standard(?: website| features)|whatever is needed|jo bhi chahiye|jo zaroori ho|as needed)\b/gi,
    reason: (t) => `"${t}" does not say which features are included.`,
  },
  {
    kind: "pages",
    field: "pages",
    re: /\b(?:few pages|kuch pages|basic pages|all (?:the )?pages|multiple pages|many pages|jitne (?:bhi )?pages|some pages)\b/gi,
    reason: (t) => `"${t}" does not say which pages, or how many.`,
  },
  {
    kind: "revisions",
    field: "revisions",
    re: /\b(?:unlimited (?:changes|revisions)|thod[ae] (?:sa )?changes?|thoda (?:sa )?change|small changes|minor changes|changes karte rahenge|as many changes|jitne changes)\b/gi,
    reason: (t) => `"${t}" does not limit how many rounds of changes are included.`,
  },
  {
    kind: "budget",
    field: "budget",
    re: /\b(?:cheap|cheaper|cheapest|sasta|sasti|saste|low budget|kam budget|kam paise|affordable|reasonable|budget[- ]friendly|flexible budget|budget (?:is |hai )?(?:flexible|negotiable|open)|negotiable|jo bhi ho|jitna kam ho|best price|minimum price|free if possible|for free|no budget|free of cost|muft|free me)\b/gi,
    reason: (t) => `"${t}" does not give an amount.`,
  },
  // Hindi (Devanagari script)
  { kind: "time", field: "deadline", re: hi("जल्द से जल्द|जल्दी|जल्द|तुरंत|फटाफट|कुछ दिनों में"), reason: (t) => `"${t}" does not give a date.` },
  { kind: "style", field: "style", re: hi("मॉडर्न|आधुनिक|सुंदर|आकर्षक|प्रीमियम|सिंपल|बढ़िया दिखने वाली|अच्छी दिखने वाली|शानदार"), reason: (t) => `"${t}" means different things to different people.` },
  { kind: "reference", field: "style", re: hi("(?:अमेज़न|अमेजन|ज़ोमैटो|जोमैटो|फ्लिपकार्ट|स्विगी|यूट्यूब|पीडब्ल्यू)\\s*(?:जैसा|जैसी|जैसे)"), reason: (t) => `"${t}" names a reference but not which part of it to copy.` },
  { kind: "budget", field: "budget", re: hi("सस्ता|सस्ती|सस्ते|कम बजट|कम पैसे"), reason: (t) => `"${t}" does not give an amount.` },
  { kind: "scope", field: "features", re: hi("सब कुछ|वगैरह|आदि"), reason: (t) => `"${t}" does not say which features are included.` },
];

/** Words that make a nearby number approximate ("15k ke around", "about 2 weeks"). */
export const APPROX = /\b(?:around|approx(?:imately|\.)?|roughly|about|lagbhag|ke around|ke aas ?paas|aas ?paas|tak ka|max(?:imum)?|upto|up to|thereabouts|kam se kam|at least|\+|-ish)\b|लगभग|के आसपास|आसपास|करीब|तकरीबन/i;

export function vagueQuestion(kind: VagueKind, terms: string[]): { en: string; hi: string } {
  const t = terms.map((x) => `"${x}"`).join(" and ");
  switch (kind) {
    case "style":
      return {
        en: `You mentioned ${t}. Could you share 2–3 websites or designs you like, and any brand colours?`,
        hi: `Aapne ${t} bola. Kya 2–3 websites ya designs bhej sakte hain jo aapko pasand hain, aur brand colours?`,
      };
    case "reference":
      return {
        en: `You mentioned ${t}. Which part should we follow: the look, the features, or both?`,
        hi: `Aapne ${t} bola. Uska kaunsa part chahiye: look, features, ya dono?`,
      };
    case "time":
      return {
        en: `You said ${t}. What exact date do you need it by?`,
        hi: `Aapne ${t} bola. Exact kis date tak chahiye?`,
      };
    case "budget":
      return {
        en: `You said ${t}. What is the exact budget, and is it fixed?`,
        hi: `Aapne ${t} bola. Exact budget kitna hai, aur kya woh fixed hai?`,
      };
    case "scope":
      return {
        en: `${cap(t)} can mean different things. Which features must be included for launch?`,
        hi: `${cap(t)} ka matlab alag-alag ho sakta hai. Launch ke liye kaunse features pakka chahiye?`,
      };
    case "pages":
      return {
        en: `You said ${t}. Which pages exactly do you need?`,
        hi: `Aapne ${t} bola. Exactly kaunse pages chahiye?`,
      };
    case "revisions":
      return {
        en: `You said ${t}. How many rounds of changes should be included in the price?`,
        hi: `Aapne ${t} bola. Price me kitne rounds ke changes include hone chahiye?`,
      };
    case "quality":
      return {
        en: `What would ${t} mean in practice for you, so we can check it before handover?`,
        hi: `${cap(t)} se aapka exact matlab kya hai, taaki handover se pehle check kar sakein?`,
      };
  }
}

function cap(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
