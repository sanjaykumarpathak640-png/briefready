import type { FieldId, ProjectType } from "./types";

export interface FieldInfo {
  label: string;
  briefLabel: string;
  priority: number;
  en: string;
  hi: string;
}

/** What each decision means, how important it is, and the default question to ask. */
export const FIELDS: Record<FieldId, FieldInfo> = {
  deliverable: {
    label: "What to build",
    briefLabel: "Project",
    priority: 0,
    en: "What exactly should we build: a website, an app, a design, a video, or something else?",
    hi: "Exactly kya banana hai: website, app, design, video ya kuch aur?",
  },
  features: {
    label: "Features",
    briefLabel: "Must-have features",
    priority: 1,
    en: "Which features are must-haves for launch? Please list them.",
    hi: "Launch ke liye kaunse features zaroori hain? Please list bhej dijiye.",
  },
  pages: {
    label: "Pages / screens",
    briefLabel: "Pages / screens",
    priority: 2,
    en: "Which pages or screens do you need (for example Home, About, Services, Contact)?",
    hi: "Kaunse pages ya screens chahiye (jaise Home, About, Services, Contact)?",
  },
  platform: {
    label: "Platform",
    briefLabel: "Platform",
    priority: 2,
    en: "Should the app work on Android, iPhone, or both?",
    hi: "App Android pe chahiye, iPhone pe, ya dono pe?",
  },
  length: {
    label: "Video length",
    briefLabel: "Length",
    priority: 2,
    en: "How long should the final video be?",
    hi: "Final video kitni lambi honi chahiye?",
  },
  formats: {
    label: "Sizes & formats",
    briefLabel: "Sizes & formats",
    priority: 2,
    en: "Which sizes and file formats do you need (for example Instagram post, A4 print, PNG or PDF)?",
    hi: "Kaunse size aur file format chahiye (jaise Instagram post, A4 print, PNG ya PDF)?",
  },
  deadline: {
    label: "Deadline",
    briefLabel: "Deadline",
    priority: 3,
    en: "What is the exact date you need this delivered by?",
    hi: "Yeh exact kis date tak chahiye?",
  },
  budget: {
    label: "Budget",
    briefLabel: "Budget",
    priority: 4,
    en: "What is the total budget, and is it fixed?",
    hi: "Total budget kitna hai, aur kya woh fixed hai?",
  },
  content: {
    label: "Content & materials",
    briefLabel: "Content (text, photos)",
    priority: 5,
    en: "Who will provide the text, photos and other content?",
    hi: "Text, photos aur baaki content kaun dega?",
  },
  hosting: {
    label: "Domain & hosting",
    briefLabel: "Domain & hosting",
    priority: 6,
    en: "Do you already have a domain and hosting? Who will pay for them?",
    hi: "Kya aapke paas domain aur hosting hai? Iska kharcha kaun dega?",
  },
  style: {
    label: "Look & style",
    briefLabel: "Visual style",
    priority: 7,
    en: "Could you share 2–3 examples you like, and any brand colours or logo?",
    hi: "Kya aap 2–3 examples bhej sakte hain jo aapko pasand hain, aur brand colours ya logo?",
  },
  revisions: {
    label: "Revisions",
    briefLabel: "Revisions included",
    priority: 8,
    en: "How many rounds of changes should be included?",
    hi: "Kitne rounds ke changes include hone chahiye?",
  },
  done: {
    label: "Definition of done",
    briefLabel: "Done when",
    priority: 9,
    en: "Who will give final approval, and when will the work count as done?",
    hi: "Final approval kaun dega, aur kaam kab 'done' maana jayega?",
  },
};

/** Key decisions per project type. These drive Missing items and the Readiness Score. */
export const KEY_FIELDS: Record<ProjectType, FieldId[]> = {
  website: ["deliverable", "features", "pages", "deadline", "budget", "content", "hosting", "style", "done"],
  app: ["deliverable", "platform", "features", "pages", "deadline", "budget", "content", "style", "done"],
  design: ["deliverable", "formats", "style", "content", "deadline", "budget", "revisions", "done"],
  video: ["deliverable", "length", "content", "style", "deadline", "budget", "revisions", "done"],
  general: ["deliverable", "features", "deadline", "budget", "content", "done"],
};

export const TYPE_LABEL: Record<ProjectType, string> = {
  website: "Website",
  app: "App",
  design: "Design",
  video: "Video",
  general: "General project",
};

export interface DeliverableRule {
  type: ProjectType;
  re: RegExp;
  label: (m: string) => string;
}

export const DELIVERABLES: DeliverableRule[] = [
  { type: "app", re: /\b(?:mobile app|android app|ios app|iphone app|web ?app|app|application)\b/gi, label: (m) => (/web/i.test(m) ? "Web app" : /android|ios|iphone|mobile/i.test(m) ? cap(m) : "App") },
  { type: "website", re: /\b(?:e-?commerce (?:site|store|website)|online (?:store|shop)|landing page|portfolio (?:site|website)|web ?site|site|web ?page|webiste|websit|wesite|webside|websie)\b/gi, label: (m) => (/commerce|store|shop/i.test(m) ? "Online store website" : /landing/i.test(m) ? "Landing page" : "Website") },
  { type: "design", re: /\b(?:logo|branding|brand identity|posters?|banners?|flyers?|brochures?|visiting cards?|business cards?|social media posts?|instagram posts?(?!\s*size)|thumbnails?|ui design|mockups?|packaging design|menu card design|invitation cards?)\b/gi, label: (m) => cap(m) },
  { type: "website", re: /(?<![\p{L}\p{M}])(?:वेबसाइट|वेब साइट)(?![\p{L}\p{M}])/gu, label: () => "Website" },
  { type: "app", re: /(?<![\p{L}\p{M}])(?:मोबाइल ऐप|ऐप|एप)(?![\p{L}\p{M}])/gu, label: () => "App" },
  { type: "design", re: /(?<![\p{L}\p{M}])(?:लोगो|पोस्टर|बैनर)(?![\p{L}\p{M}])/gu, label: (m) => (m === "लोगो" ? "Logo" : m === "पोस्टर" ? "Poster" : "Banner") },
  { type: "video", re: /(?<![\p{L}\p{M}])(?:वीडियो|रील)(?![\p{L}\p{M}])/gu, label: (m) => (m === "रील" ? "Reel" : "Video") },
  { type: "video", re: /\b(?:videos?|reels?|short film|promo|ad film|youtube video|animation|video editing|wedding film|vlog)\b/gi, label: (m) => cap(m) },
];

export interface FeatureRule {
  id: string;
  label: string;
  re: RegExp;
  /** When set, mentioning this feature still leaves an important choice open. */
  ambiguous?: { reason: string; en: string; hi: string; resolveRe: RegExp; unlessRe?: RegExp };
}

const HB = "(?<![\\p{L}\\p{M}])";
const HE = "(?![\\p{L}\\p{M}])";
const hi = (words: string) => new RegExp(`${HB}(?:${words})${HE}`, "gu");

export const FEATURES: FeatureRule[] = [
  {
    id: "online_order",
    label: "Online ordering",
    re: /\b(?:online orders?|online ordering|order online|orders? (?:lena|le sake|lene|accept)|take orders?)\b/gi,
    ambiguous: {
      reason: "Ordering can mean a cart with online payment, or orders sent to WhatsApp/phone.",
      en: "For online orders, should customers pay on the website, or should orders come to you on WhatsApp/phone? Delivery, pickup, or both?",
      hi: "Online order me customer website pe hi payment karega, ya order WhatsApp/phone pe aayega? Delivery, pickup ya dono?",
      resolveRe: /\b(?:whatsapp|phone|call|cash on delivery|cod|upi|online payment|razorpay|card|pickup|pick up|delivery|cart)\b/i,
    },
  },
  {
    id: "payment",
    label: "Payments",
    re: /\b(?:payment gateway|razorpay|stripe|paytm|upi payments?|upi|online payments?|payments?)\b/gi,
    ambiguous: {
      reason: "The payment method is not named.",
      en: "Which payment methods do you need (UPI, cards, cash on delivery)?",
      hi: "Kaunse payment methods chahiye (UPI, card, cash on delivery)?",
      resolveRe: /\b(?:upi|card|razorpay|stripe|paytm|cod|cash on delivery|net ?banking)\b/i,
      unlessRe: /gateway|razorpay|stripe|paytm|upi/i,
    },
  },
  {
    id: "login",
    label: "User login",
    re: /\b(?:log ?in|sign ?up|user accounts?|registration|register)\b/gi,
    ambiguous: {
      reason: "Who needs to log in is not said.",
      en: "Who needs to log in: customers, staff/admin, or both?",
      hi: "Login kisko karna hai: customers, staff/admin, ya dono?",
      resolveRe: /\b(?:customers?|admin|staff|users?|students?|members?|teachers?|both|dono)\b/i,
    },
  },
  {
    id: "ecommerce",
    label: "Product catalogue & cart",
    re: /\b(?:e-?commerce|online (?:store|shop)|sell (?:products|online|items)|product (?:listing|catalogue|catalog)|add to cart|cart)\b/gi,
    ambiguous: {
      reason: "Number of products and who manages them are not said.",
      en: "Roughly how many products will you sell, and who will add or update them?",
      hi: "Lagbhag kitne products bechenge, aur unhe add/update kaun karega?",
      resolveRe: /\b\d+\s*(?:products?|items?)\b|\b(?:we will add|main add|hum add|you add|aap add)\b/i,
    },
  },
  {
    id: "admin",
    label: "Admin panel",
    re: /\b(?:admin (?:panel|dashboard|side)|cms|backend panel)\b/gi,
    ambiguous: {
      reason: "What the admin should be able to change is not said.",
      en: "What should the admin panel let you change (products, prices, orders, content)?",
      hi: "Admin panel se aap kya-kya change karna chahte hain (products, prices, orders, content)?",
      resolveRe: /\b(?:products?|prices?|orders?|content|menu|users?|bookings?)\b/i,
    },
  },
  { id: "menu", label: "Menu section", re: /\bmenu(?! card design)\b/gi },
  { id: "booking", label: "Booking / appointments", re: /\b(?:bookings?|appointments?|reservations?|slot booking|book (?:a |the )?(?:slots?|tables?|classes?|sessions?|appointments?)|slot book)\b/gi },
  { id: "slideshow", label: "Photo slideshow", re: /\b(?:photo )?slide ?shows?\b/gi },
  { id: "gallery", label: "Photo gallery", re: /\b(?:gallery|photos? section|portfolio section)\b/gi },
  { id: "contact", label: "Contact / enquiry form", re: /\b(?:contact (?:form|page|us|details|section)|enquiry form|inquiry form|lead form)\b/gi },
  { id: "blog", label: "Blog", re: /\bblogs?\b/gi },
  { id: "whatsapp", label: "WhatsApp button", re: /\b(?:whatsapp (?:button|chat|link|integration|icon)|chat on whatsapp)\b/gi },
  { id: "map", label: "Map / location", re: /\b(?:google maps?|maps?|location pin)\b/gi },
  { id: "reviews", label: "Reviews / testimonials", re: /\b(?:reviews?|testimonials?|ratings?)\b/gi },
  { id: "instagram", label: "Instagram feed / social links", re: /\b(?:instagram (?:feed|integration|link)|insta feed|social (?:media )?links?)\b/gi },
  { id: "chatbot", label: "Chatbot / live chat", re: /\b(?:chat ?bot|live chat|ai chat)\b/gi },
  { id: "chat", label: "Chat / messaging", re: /\b(?:in-app chat|chat(?! ?bot| on whatsapp)|messaging)\b/gi },
  { id: "donate", label: "Donations", re: /\b(?:donate(?: button| now)?|donations?)\b/gi },
  { id: "notifications", label: "Notifications", re: /\b(?:push notifications?|notifications?|notices?|announcements?|sms alerts?|email alerts?|reminders?)\b/gi },
  { id: "search", label: "Search & filters", re: /\b(?:search (?:bar|option|feature)|search|filters?)\b/gi },
  { id: "multilang", label: "Multiple languages", re: /\b(?:hindi (?:and|aur|&) english|english (?:and|aur|&) hindi|multi-?lingual|multiple languages|bilingual)\b/gi },
  { id: "seo", label: "SEO", re: /\bseo\b(?![- ]friendly)/gi },
  { id: "tracking", label: "Order / live tracking", re: /\b(?:order tracking|live tracking|tracking)\b/gi },
  { id: "membership", label: "Memberships / subscriptions", re: /\b(?:memberships?|subscriptions?)\b/gi },
  { id: "workouts", label: "Workout / diet plans", re: /\b(?:workouts?(?: plans?)?|exercise plans?|diet plans?|diet charts?)\b/gi },
  { id: "progress", label: "Progress tracking", re: /\b(?:progress (?:tracking|tracker|report)|track progress)\b/gi },
  { id: "attendance", label: "Attendance", re: /\battendance\b/gi },
  { id: "responsive", label: "Mobile-friendly / responsive", re: /\b(?:mobile[- ]friendly|responsive|mobile pe (?:bhi )?(?:chale|chalni|dikhe))\b/gi },
  { id: "subtitles", label: "Subtitles / captions", re: /\b(?:subtitles?|captions?)\b/gi },
  { id: "music", label: "Background music", re: /\b(?:background music|bgm|music|songs?)\b/gi },
  { id: "transitions", label: "Transitions / effects", re: /\b(?:transitions?|effects?|colou?r grading)\b/gi },
  { id: "logo_design", label: "Logo", re: /\blogo (?:bhi )?(?:bana|design|create|make)\w*/gi },
];

/** Hindi (Devanagari) words for the same features; they reuse the English rule's id and wording. */
const HI_FEATURES: [string, string][] = [
  ["online_order", "ऑनलाइन ऑर्डर|ऑर्डर लेना|ऑर्डर ले सके"],
  ["payment", "पेमेंट|भुगतान|यूपीआई"],
  ["login", "लॉगिन|लॉग इन|रजिस्ट्रेशन"],
  ["menu", "मेनू|मेन्यू"],
  ["booking", "बुकिंग|अपॉइंटमेंट"],
  ["gallery", "गैलरी"],
  ["blog", "ब्लॉग"],
  ["contact", "संपर्क फॉर्म|कॉन्टैक्ट फॉर्म"],
  ["reviews", "रिव्यू|समीक्षा"],
  ["instagram", "इंस्टाग्राम फीड|इंस्टाग्राम"],
  ["notifications", "नोटिफिकेशन|सूचना"],
  ["attendance", "हाज़िरी|हाजिरी|अटेंडेंस"],
  ["music", "म्यूज़िक|म्यूजिक|गाना|संगीत"],
];
for (const [id, words] of HI_FEATURES) {
  const base = FEATURES.find((f) => f.id === id)!;
  FEATURES.push({ ...base, re: hi(words) });
}

/** Objects whose supplier can be stated (client provides X / builder provides X). */
export const ASSETS: { re: RegExp; label: string; field: FieldId; core: boolean }[] = [
  { re: /\blogo\b|लोगो/i, label: "logo", field: "content", core: false },
  { re: /\b(?:photos?|images?|pics?|pictures?|footage|clips?|raw videos?)\b|फोटो|फ़ोटो|तस्वीरें|तस्वीर/i, label: "photos / footage", field: "content", core: true },
  { re: /\b(?:content|text|copy|matter|details|information|info)\b|कंटेंट|टेक्स्ट|जानकारी/i, label: "text / content", field: "content", core: true },
  { re: /\b(?:menu|prices?|price list|rate list|product details|products list)\b/i, label: "menu / prices", field: "content", core: true },
  { re: /\bdomain\b/i, label: "domain", field: "hosting", core: true },
  { re: /\b(?:hosting|server)\b/i, label: "hosting", field: "hosting", core: true },
];

export const CLIENT_PROVIDES =
  /\b(?:humare paas|hamare paas|mere paas|apne paas|we (?:have|already have|will provide|will send|will share|'ll send|'ll provide|'ll share)|i (?:have|already have|will provide|will send|will share|'ll send|'ll provide|'ll share)|our own|main bhej\w*|hum bhej\w*|bhej (?:denge|dunga|dungi|deta|deti|dete)|de (?:denge|dunga|dungi|deta|deti|dete)|provide kar\w*|share kar\w*|ready hai|available hai|paas hai|(?:provided|supplied) by (?:me|us)|from (?:our|my) (?:own )?(?=raw|photos|footage|clips|videos|content|images)|(?:a |our |my )?(?:volunteer|team member|staff|colleague|team) will (?:write|provide|send|share|give))\b|हमारे पास|मेरे पास|भेज दूंगा|भेज दूँगा|भेज देंगे|भेज दूंगी|दे दूंगा|दे दूँगा|दे देंगे|हम देंगे|मैं दूंगा/i;

export const BUILDER_PROVIDES =
  /\b(?:you (?:will |should |can |need to |have to )?(?:write|arrange|provide|find|buy|shoot|handle|source)|aap(?:ko)? (?:hi )?(?:likh|arrange|kharid|shoot|dekh)\w*|tum(?:ko|he)? (?:hi )?(?:likh|arrange|kharid|shoot|dekh)\w*|(?:aap|tum) hi (?:karo|karna|dekh lo)|arrange (?:kar dena|karna|kar do)|likh (?:dena|do))\b/i;

function cap(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
