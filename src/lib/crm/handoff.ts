import type { QuoteLead } from "@/lib/leads/types";
import { leadImageRefs, parseLeadStorageRef, storagePathFromRef } from "@/lib/security/lead-media";

/** Sources that sales handle in the Changtee CRM instead of on LINE. */
const CRM_HANDOFF_SOURCES = new Set<QuoteLead["source"]>(["quote", "estimate"]);

const HANDOFF_TIMEOUT_MS = 6000;
/** The ERP downloads the file itself; a 40 MB clip needs far longer than the lead handoff. */
const MEDIA_TIMEOUT_MS = 55_000;
const MEDIA_LINK_SECONDS = 10 * 60;
const MAX_MEDIA_FILES = 10;
const MAX_HANDOFF_ATTEMPTS = 5;
const RETRY_AFTER_MS = 2 * 60 * 1000;

export interface CrmMediaJob {
  kind: "crm_media";
  webLeadId: string;
  index: number;
  ref: string;
}

class PermanentHandoffError extends Error {}

function isMediaJob(payload: unknown): payload is CrmMediaJob {
  return Boolean(payload && typeof payload === "object" && (payload as CrmMediaJob).kind === "crm_media");
}

/** Only private lead uploads can be copied; the slot index stays tied to the customer's file order. */
export function crmMediaJobs(lead: Pick<QuoteLead, "id" | "siteImageUrls" | "siteImageUrl">): CrmMediaJob[] {
  return leadImageRefs(lead)
    .slice(0, MAX_MEDIA_FILES)
    .flatMap((value, index) => {
      const ref = parseLeadStorageRef(value);
      return ref ? [{ kind: "crm_media" as const, webLeadId: lead.id, index, ref }] : [];
    });
}

/** Sibling of the lead endpoint: .../api/changtee/web-lead -> .../api/changtee/web-lead-media */
export function crmMediaUrl(leadUrl: string) {
  return new URL("web-lead-media", leadUrl.endsWith("/") ? leadUrl.slice(0, -1) : leadUrl).toString();
}

type ServiceSupabase = ReturnType<typeof import("@/lib/supabase/server").createServiceSupabase>;

export type CrmHandoffResult =
  | { ok: true; soNumber: string | null; created: boolean }
  | { ok: false; skipped: true }
  | { ok: false; skipped?: false; error: string };

function handoffConfig() {
  const url = process.env.ENTERPRISE_WEBHOOK_URL?.trim();
  const secret = process.env.ENTERPRISE_WEBHOOK_SECRET?.trim();
  return url && secret ? { url, secret } : null;
}

/** While the ERP endpoint is not configured, quote leads keep the LINE claim flow. */
export function isCrmHandoffEnabled() {
  return handoffConfig() !== null;
}

export function isCrmHandoffSource(source: string) {
  return CRM_HANDOFF_SOURCES.has(source as QuoteLead["source"]);
}

/** Leads that sales handle in the Changtee CRM, not by tapping a name on LINE. */
export function isCrmManagedLead(source: string) {
  return isCrmHandoffEnabled() && isCrmHandoffSource(source);
}

function noteWithAttachments(lead: QuoteLead) {
  const files = leadImageRefs(lead).length;
  const copied = crmMediaJobs(lead).length;
  const parts = [lead.note?.trim() || null];
  if (files > copied) {
    parts.push(
      `à¹à¸™à¸šà¸£à¸¹à¸›/à¸„à¸¥à¸´à¸›à¸«à¸™à¹‰à¸²à¸‡à¸²à¸™ ${files} à¹„à¸Ÿà¸¥à¹Œ à¸šà¸²à¸‡à¹„à¸Ÿà¸¥à¹Œà¸”à¸¹à¹„à¸”à¹‰à¹€à¸‰à¸žà¸²à¸°à¹ƒà¸™à¸«à¸¥à¸±à¸‡à¸šà¹‰à¸²à¸™à¹€à¸§à¹‡à¸š`,
    );
  }
  return parts.filter(Boolean).join("\n\n");
}

/** Files follow as separate media jobs; the lead itself only carries how many are coming. */
export function crmHandoffPayload(lead: QuoteLead) {
  return {
    webLeadId: lead.id,
    quoteNo: lead.quoteNo ?? "",
    source: lead.source,
    submittedAt: lead.createdAt,
    contactName: lead.contactName,
    phone: lead.phone,
    email: lead.email || "",
    lineId: lead.lineId ?? "",
    contactType: lead.contactType,
    businessName: lead.businessName ?? "",
    jobTitle: lead.jobTitle ?? "",
    installAddress: lead.installAddress === "-" ? "" : lead.installAddress,
    productType: lead.productType,
    requestedSize: lead.requestedSize ?? "",
    callbackDate: lead.callbackDate ?? "",
    referralSource: lead.referralSource,
    note: noteWithAttachments(lead),
    siteImageUrls: [] as string[],
    siteMediaCount: crmMediaJobs(lead).length,
  };
}

/** Signs a fresh 10-minute link at send time, so a retry days later still works. */
async function postMediaToErp(job: CrmMediaJob) {
  const config = handoffConfig();
  if (!config) throw new Error("ENTERPRISE_WEBHOOK_URL not configured");
  const { createSignedUploadUrl } = await import("@/lib/storage/upload");
  const url = await createSignedUploadUrl(storagePathFromRef(job.ref), MEDIA_LINK_SECONDS);
  if (!url) throw new Error("sign media link failed");
  const res = await fetch(crmMediaUrl(config.url), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.secret}`,
    },
    body: JSON.stringify({ webLeadId: job.webLeadId, index: job.index, fileName: "", url }),
    signal: AbortSignal.timeout(MEDIA_TIMEOUT_MS),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
  if (res.ok && body?.ok) return;
  const message = body?.message ? `ERP ${res.status}: ${body.message}` : `ERP HTTP ${res.status}`;
  // 400/422: the file or link will never be accepted; 409 means the lead is not in the CRM yet.
  if (res.status === 400 || res.status === 422) throw new PermanentHandoffError(message);
  throw new Error(message);
}

async function sendJob(payload: unknown) {
  if (isMediaJob(payload)) {
    await postMediaToErp(payload);
    return { soNumber: null };
  }
  return postToErp(payload as ReturnType<typeof crmHandoffPayload>);
}

async function postToErp(payload: ReturnType<typeof crmHandoffPayload>) {
  const config = handoffConfig();
  if (!config) throw new Error("ENTERPRISE_WEBHOOK_URL not configured");
  const res = await fetch(config.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.secret}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(HANDOFF_TIMEOUT_MS),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => null)) as
    | { ok?: boolean; soNumber?: string | null; created?: boolean; message?: string }
    | null;
  if (!res.ok || !body?.ok) {
    throw new Error(body?.message ? `ERP ${res.status}: ${body.message}` : `ERP HTTP ${res.status}`);
  }
  return { soNumber: body.soNumber ?? null, created: body.created !== false };
}

async function serviceSupabase(): Promise<ServiceSupabase | null> {
  try {
    const { createServiceSupabase } = await import("@/lib/supabase/server");
    return createServiceSupabase();
  } catch {
    return null;
  }
}

async function recordHandoffEvent(
  supabase: ServiceSupabase,
  lead: Pick<QuoteLead, "id" | "status">,
  soNumber: string | null,
) {
  await supabase.from("lead_events").insert({
    lead_id: lead.id,
    from_status: lead.status,
    to_status: lead.status,
    note: soNumber ? `à¸ªà¹ˆà¸‡à¹€à¸‚à¹‰à¸² CRM à¹à¸¥à¹‰à¸§ ${soNumber}` : "à¸ªà¹ˆà¸‡à¹€à¸‚à¹‰à¸² CRM à¹à¸¥à¹‰à¸§",
  });
}

/**
 * Sends a new quote lead to the Changtee CRM. A failure never reaches the
 * customer: the job row stays `failed` and `retryFailedCrmHandoffs` resends it.
 */
export async function handOffLeadToCrm(lead: QuoteLead): Promise<CrmHandoffResult> {
  if (!isCrmHandoffSource(lead.source) || !handoffConfig()) {
    return { ok: false, skipped: true };
  }
  const payload = crmHandoffPayload(lead);
  const supabase = await serviceSupabase();
  let jobId: string | null = null;
  if (supabase) {
    const { data, error } = await supabase
      .from("outbound_jobs")
      .insert({ channel: "webhook", lead_id: lead.id, payload, status: "pending", attempts: 0 })
      .select("id")
      .single();
    if (error) console.error("crm handoff job", error.message, error.code);
    jobId = (data?.id as string | undefined) ?? null;
    const media = crmMediaJobs(lead);
    if (media.length > 0) {
      const queued = await supabase.from("outbound_jobs").insert(
        media.map((job) => ({ channel: "webhook", lead_id: lead.id, payload: job, status: "pending", attempts: 0 })),
      );
      if (queued.error) console.error("crm media jobs", queued.error.message, queued.error.code);
    }
  }

  try {
    const sent = await postToErp(payload);
    if (supabase) {
      if (jobId) {
        await supabase
          .from("outbound_jobs")
          .update({
            status: "sent",
            attempts: 1,
            last_error: null,
            processed_at: new Date().toISOString(),
          })
          .eq("id", jobId);
      }
      await recordHandoffEvent(supabase, lead, sent.soNumber);
    }
    return { ok: true, ...sent };
  } catch (err) {
    const message = err instanceof Error ? err.message : "ERP handoff failed";
    console.error("crm handoff", message);
    if (supabase && jobId) {
      await supabase
        .from("outbound_jobs")
        .update({
          status: "failed",
          attempts: 1,
          last_error: message.slice(0, 500),
          processed_at: new Date().toISOString(),
        })
        .eq("id", jobId);
    }
    return { ok: false, error: message };
  }
}

async function markJob(
  supabase: ServiceSupabase,
  id: string,
  attempts: number,
  err: unknown,
) {
  const message = err instanceof Error ? err.message : "ERP handoff failed";
  await supabase
    .from("outbound_jobs")
    .update({
      status: "failed",
      attempts: err instanceof PermanentHandoffError ? MAX_HANDOFF_ATTEMPTS : attempts,
      last_error: message.slice(0, 500),
      processed_at: new Date().toISOString(),
    })
    .eq("id", id);
}

/**
 * Copies one lead's site files into the CRM card, after the customer already got
 * their answer. Anything not sent within the budget stays pending for the retry.
 */
export async function deliverCrmMedia(leadId: string, budgetMs = 60_000) {
  if (!handoffConfig()) return { sent: 0, left: 0 };
  const supabase = await serviceSupabase();
  if (!supabase) return { sent: 0, left: 0 };
  const { data: jobs, error } = await supabase
    .from("outbound_jobs")
    .select("id, payload, attempts")
    .eq("channel", "webhook")
    .eq("lead_id", leadId)
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(MAX_MEDIA_FILES);
  if (error) {
    console.error("crm media list", error.message, error.code);
    return { sent: 0, left: 0 };
  }
  const deadline = Date.now() + budgetMs;
  let sent = 0;
  const media = (jobs ?? []).filter((job) => isMediaJob(job.payload));
  for (const job of media) {
    if (Date.now() > deadline) break;
    const attempts = Number(job.attempts ?? 0) + 1;
    try {
      await postMediaToErp(job.payload as CrmMediaJob);
      await supabase
        .from("outbound_jobs")
        .update({ status: "sent", attempts, last_error: null, processed_at: new Date().toISOString() })
        .eq("id", job.id);
      sent += 1;
    } catch (err) {
      console.error("crm media", err instanceof Error ? err.message : "failed");
      await markJob(supabase, job.id, attempts, err);
    }
  }
  return { sent, left: media.length - sent };
}

/**
 * Resends failed CRM jobs and picks up jobs left pending by a request that ended early.
 * The ERP is idempotent on webLeadId and on each file slot, so a resend never duplicates.
 */
export async function retryFailedCrmHandoffs(limit = 10, budgetMs = 60_000) {
  if (!handoffConfig()) return { retried: 0, sent: 0 };
  const supabase = await serviceSupabase();
  if (!supabase) return { retried: 0, sent: 0 };

  const cutoff = new Date(Date.now() - RETRY_AFTER_MS).toISOString();
  const { data: jobs, error } = await supabase
    .from("outbound_jobs")
    .select("id, lead_id, payload, attempts")
    .eq("channel", "webhook")
    .lt("attempts", MAX_HANDOFF_ATTEMPTS)
    .or(`and(status.eq.failed,processed_at.lt."${cutoff}"),and(status.eq.pending,created_at.lt."${cutoff}")`)
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) {
    console.error("crm handoff retry list", error.message, error.code);
    return { retried: 0, sent: 0 };
  }

  const deadline = Date.now() + budgetMs;
  const leadNotInCrm = new Set<string>();
  let sent = 0;
  let retried = 0;
  for (const job of jobs ?? []) {
    if (Date.now() > deadline) break;
    // Files would only bounce with 409 and burn their attempts while the lead itself is still failing.
    if (job.lead_id && isMediaJob(job.payload) && leadNotInCrm.has(String(job.lead_id))) continue;
    retried += 1;
    const attempts = Number(job.attempts ?? 0) + 1;
    try {
      const result = await sendJob(job.payload);
      await supabase
        .from("outbound_jobs")
        .update({ status: "sent", attempts, last_error: null, processed_at: new Date().toISOString() })
        .eq("id", job.id);
      if (job.lead_id && !isMediaJob(job.payload)) {
        const { data: lead } = await supabase
          .from("leads")
          .select("id, status")
          .eq("id", job.lead_id)
          .maybeSingle();
        if (lead) {
          await recordHandoffEvent(
            supabase,
            { id: String(lead.id), status: lead.status as QuoteLead["status"] },
            result.soNumber,
          );
        }
      }
      sent += 1;
    } catch (err) {
      if (job.lead_id && !isMediaJob(job.payload)) leadNotInCrm.add(String(job.lead_id));
      await markJob(supabase, job.id, attempts, err);
    }
  }
  return { retried, sent };
}
