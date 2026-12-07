export type Status = "confirmed" | "unclear" | "missing" | "newscope";
export type Source = "rule" | "ai" | "user" | "reply";
export type ProjectType = "website" | "app" | "design" | "video" | "general";
export type Lang = "en" | "hi";

export type FieldId =
  | "deliverable"
  | "features"
  | "pages"
  | "platform"
  | "deadline"
  | "budget"
  | "style"
  | "content"
  | "hosting"
  | "revisions"
  | "done"
  | "length"
  | "formats";

export interface Span {
  start: number;
  end: number;
}

/** One reviewed point shown to the user. */
export interface Item {
  id: string;
  field: FieldId;
  label: string;
  status: Status;
  /** Exact text from the request (or reply) this item is based on. Absent for Missing items. */
  quote?: string;
  span?: Span;
  /** Which text the span points into. */
  from?: "request" | "reply";
  /** Short value used in the brief when Confirmed, e.g. "20 Dec" or "₹15,000". */
  value?: string;
  reason: string;
  source: Source;
  /** True when Quote-Lock found the quote in the text. */
  verified?: boolean;
  /** Set when an AI suggestion failed Quote-Lock and was downgraded. */
  downgraded?: boolean;
  /** For New scope items: has the builder accepted it into the brief? */
  accepted?: boolean;
  questionKey?: string;
  /** The exact word(s) that triggered this item, used for highlighting. */
  anchor?: Span;
  /** Who supplies an asset (for responsibility items). */
  role?: "client" | "builder";
  /** Whether this item settles its whole field (e.g. a logo alone does not settle "content"). */
  core?: boolean;
  featureId?: string;
  vagueKind?: string;
  quoteMethod?: "exact" | "fuzzy" | "none";
}

export interface Question {
  id: string;
  field: FieldId;
  priority: number;
  en: string;
  hi: string;
  include: boolean;
}

export interface BriefField {
  field: FieldId | "project" | "clientProvides" | "builderProvides";
  label: string;
  value: string;
  confirmed: boolean;
  note?: string;
}

export interface Analysis {
  request: string;
  projectType: ProjectType;
  detectedType: ProjectType;
  items: Item[];
  brief: BriefField[];
  checklist: { id: string; text: string; done: boolean }[];
  questions: Question[];
  score: { value: number; confirmed: number; total: number };
  ai: { used: boolean; provider?: string; added: number; downgraded: number; error?: string };
  createdAt: string;
}

export interface ReplyChange {
  field: FieldId;
  label: string;
  before: string;
  after: string;
}

export interface ReplyResult {
  reply: string;
  resolved: Item[];
  stillOpen: Item[];
  newScope: Item[];
  changes: ReplyChange[];
  suggestedReply: { en: string; hi: string };
}
