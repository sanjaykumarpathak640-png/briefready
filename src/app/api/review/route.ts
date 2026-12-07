import { z } from "zod";
import { analyzeReply, analyzeRequest, applyReply, MAX_INPUT } from "@/lib/analyze";
import { enrich } from "@/lib/ai";

export const maxDuration = 30;

const Body = z.object({
  request: z.string().min(1).max(MAX_INPUT),
  projectType: z.enum(["auto", "website", "app", "design", "video", "general"]).optional(),
  reply: z.string().max(MAX_INPUT).optional(),
  ai: z.boolean().optional(),
});

// Best-effort rate limit (per server instance).
const hits = new Map<string, { n: number; t: number }>();
function limited(ip: string): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > 60_000) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  h.n++;
  return h.n > 30;
}

/**
 * POST /api/review
 * { request: string, projectType?: "auto"|"website"|"app"|"design"|"video"|"general", reply?: string, ai?: boolean }
 * Returns the full analysis (and the reply result when `reply` is given).
 */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return Response.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return Response.json({ error: `Send JSON with a "request" string (1–${MAX_INPUT} characters).` }, { status: 400 });
  }

  let analysis = analyzeRequest(body.request, body.projectType ?? "auto");
  if (body.ai !== false) analysis = await enrich(analysis);

  if (body.reply) {
    const reply = analyzeReply(analysis, body.reply);
    return Response.json({ analysis: applyReply(analysis, reply), reply });
  }
  return Response.json({ analysis });
}

export async function GET() {
  return Response.json({
    name: "BriefReady API",
    usage: 'POST /api/review with JSON { "request": "client message", "projectType": "auto", "reply": "optional client reply" }',
    principle: "No quote, no claim: every Confirmed item carries a quote verified in the request.",
  });
}
