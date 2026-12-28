import { NextResponse } from "next/server";
import { Resend, type CreateEmailRequestOptions } from "resend";
import { SITE } from "@/app/lib/data";
import { CONTACT_COPY, CONTACT_LIMITS } from "@/app/lib/contact-copy";
import { validate } from "@/app/components/press/inquiry";

const MAX_BODY_BYTES = 32_768;
const SEND_TIMEOUT_MS = 10_000;
const EMAIL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const UUID_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const attempts = new Map<string, { expires: number; count: number }>();
const localInbox = new Map<string, { expires: number; text: string }>();

function deliveryAvailable(hosted:boolean) {
  return Boolean(process.env.RESEND_FROM_EMAIL?.trim() && process.env.RESEND_API_KEY?.trim() &&
    process.env.PRESS_ENABLE_DELIVERY === "yes" && (!hosted || process.env.VERCEL_ENV === "production"));
}

function isLocalInbox(url:URL,hosted:boolean) {
  return !hosted && ["localhost","127.0.0.1","[::1]"].includes(url.hostname) && process.env.PORTFOLIO_TEST_INBOX === "1";
}

export async function GET(request:Request) {
  const hosted=process.env.VERCEL==="1";
  return NextResponse.json({available:deliveryAvailable(hosted)||isLocalInbox(new URL(request.url),hosted)},{
    headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex"},
  });
}

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

async function readBody(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError("Missing body");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => undefined);
        throw new RangeError("Body too large");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as unknown;
  } finally {
    reader.releaseLock();
  }
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function hasControlCharacters(value: string, multiline = false) {
  for (const character of value) {
    const code = character.charCodeAt(0);
    const allowedWhitespace = multiline && (code === 9 || code === 10 || code === 13);
    if ((code < 32 && !allowedWhitespace) || code === 127) return true;
  }
  return false;
}

export async function POST(request: Request) {
  const errors = CONTACT_COPY.errors;
  const hosted = process.env.VERCEL === "1";
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const local = isLocalInbox(url,hosted);
  // Hosted delivery only accepts requests from the portfolio, never previews.
  const expected = hosted ? "https://www.parthspace.in" : url.origin;
  if (origin !== expected && (hosted || origin !== `http://${request.headers.get("host")}` || !loopback)) {
    return errorResponse(errors.invalid, 403);
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return errorResponse(errors.contentType, 415);
  }

  let body: unknown;
  try {
    body = await readBody(request);
  } catch (error) {
    return errorResponse(error instanceof RangeError ? errors.tooLarge : errors.malformed,
      error instanceof RangeError ? 413 : 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse(errors.invalid, 400);
  }
  const fields = body as Record<string, unknown>;
  if ("category" in fields) {
    const project = validate(fields);
    if (!project || fields.company) return errorResponse(errors.invalid, 400);
    fields.message = [
      `Category: ${project.category}`, `Budget: ${project.budget || "Open"}`,
      `Timeline: ${project.timeline || "Open"}`, "", project.description,
    ].join("\n");
  }
  if (typeof fields.name !== "string" || typeof fields.email !== "string" || typeof fields.message !== "string") {
    return errorResponse(errors.invalid, 400);
  }
  if (fields.name.length > CONTACT_LIMITS.name || fields.email.length > CONTACT_LIMITS.email || fields.message.length > CONTACT_LIMITS.message) {
    return errorResponse(errors.tooLarge, 400);
  }

  const name = fields.name.trim();
  const email = fields.email.trim();
  const message = fields.message.trim();
  const localPart = email.split("@")[0];
  if (!name || !message || hasControlCharacters(name) || hasControlCharacters(message, true)
    || !EMAIL_PATTERN.test(email) || localPart.length > 64 || localPart.startsWith(".") || localPart.endsWith(".") || localPart.includes("..")) {
    return errorResponse(errors.invalid, 400);
  }

  const requestKey = request.headers.get("idempotency-key");
  if ((requestKey && !UUID_PATTERN.test(requestKey)) || (("category" in fields || hosted || local) && !requestKey)) {
    return errorResponse(errors.invalid, 400);
  }
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (!local && !deliveryAvailable(hosted)) {
    return errorResponse(errors.unavailable, 503);
  }

  // A burst limiter per process; enable the shared Vercel WAF rule before live delivery.
  if (hosted || local) {
    const now = Date.now();
    for (const [id, bucket] of attempts) if (bucket.expires <= now) attempts.delete(id);
    const client = hosted ? request.headers.get("x-vercel-forwarded-for") || "unknown" : "local";
    const bucket = attempts.get(client) ?? { expires: now + 60_000, count: 0 };
    if (bucket.count >= 8 || attempts.size >= 1000 && !attempts.has(client)) {
      return NextResponse.json({ error: "Please wait a minute before retrying." }, {
        status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60" },
      });
    }
    bucket.count++;
    attempts.set(client, bucket);
    if (local) {
      // Capture sample submissions only, in memory, with no external delivery.
      for (const [id, item] of localInbox) if (item.expires <= now) localInbox.delete(id);
      if (!localInbox.has(requestKey!)) {
        if (localInbox.size >= 50) return errorResponse(errors.unavailable, 503);
        localInbox.set(requestKey!, { expires: now + 300_000, text: [SITE.email, name, email, message].join("\n") });
      }
      return NextResponse.json({ detail: "local" }, { headers: { "Cache-Control": "no-store" } });
    }
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    // This SDK forwards request options to fetch, but omits signal from its types.
    const options: CreateEmailRequestOptions & { signal: AbortSignal } = {
      signal: controller.signal,
      idempotencyKey: `contact/${requestKey || crypto.randomUUID()}`,
    };
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("Email timeout"));
      }, SEND_TIMEOUT_MS);
    });
    const { data, error } = await Promise.race([
      resend.emails.send({
        from: from!,
        to: [SITE.email],
        replyTo: email,
        subject: `Portfolio inquiry from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
        html: `<h2>New Portfolio Inquiry</h2><p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
      }, options),
      timeout,
    ]);
    if (controller.signal.aborted) return errorResponse(errors.timeout, 504);
    if (error || !data?.id) return errorResponse(errors.failed, 502);
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return errorResponse(controller.signal.aborted ? errors.timeout : errors.failed,
      controller.signal.aborted ? 504 : 502);
  } finally {
    clearTimeout(timer);
  }
}
