import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { retryFailedCrmHandoffs } from "@/lib/crm/handoff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. */
function isAuthorized(request: Request, secret: string) {
  const given = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ ok: false, error: "not configured" }, { status: 503 });
  }
  if (!isAuthorized(request, secret)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  try {
    const result = await retryFailedCrmHandoffs(40, 230_000);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("crm handoff cron", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ ok: false, error: "retry failed" }, { status: 500 });
  }
}
