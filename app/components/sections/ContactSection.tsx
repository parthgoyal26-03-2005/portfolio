"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Mail, RefreshCw, Send, Download } from "lucide-react";
import { SITE, SOCIAL_LINKS } from "@/app/lib/data";
import { CONTACT_COPY as copy, CONTACT_LIMITS } from "@/app/lib/contact-copy";
import { PROFILE } from "@/app/lib/portfolio";

type Status = "idle" | "pending" | "success" | "error";

export function ContactSection() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const request = useRef<AbortController | null>(null);
  const retry = useRef<{ body: string; key: string } | null>(null);
  const statusMessage = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (formOpen) document.getElementById("contact-name")?.focus();
  }, [formOpen]);

  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );
  useEffect(() => {
    if (status === "success" || status === "error")
      statusMessage.current?.focus();
  }, [status]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!name || !email || !message) {
      setError(copy.errors.invalid);
      setStatus("error");
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setStatus("pending");
    setError("");
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const body = JSON.stringify({ name, email, message });
      if (retry.current?.body !== body)
        retry.current = { body, key: crypto.randomUUID() };
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": retry.current.key,
        },
        body,
        signal: controller.signal,
      });
      const result: unknown = await response.json();
      if (request.current !== controller) return;
      if (!response.ok) {
        const serverError =
          result && typeof result === "object" && "error" in result
            ? result.error
            : null;
        const knownError = Object.values(copy.errors).find(
          (value) => value === serverError,
        );
        setError(knownError ?? copy.errors.failed);
        setStatus("error");
        return;
      }
      if (
        !result ||
        typeof result !== "object" ||
        !("success" in result) ||
        result.success !== true
      ) {
        throw new Error("Invalid response");
      }
      form.reset();
      retry.current = null;
      setStatus("success");
    } catch {
      if (request.current === controller) {
        setError(copy.errors.timeout);
        setStatus("error");
      }
    } finally {
      clearTimeout(timer);
      if (request.current === controller) request.current = null;
    }
  }

  const pending = status === "pending";
  return (
    <section
      id="contact"
      className="section-band contact-section"
      aria-labelledby="contact-heading"
    >
      <div className="section-shell">
        <div className="contact-layout">
          <div>
            <p className="eyebrow">Have something in mind?</p>
            <h2 id="contact-heading" className="section-heading">
              LET&apos;S BUILD<br />SOMETHING <span>TOGETHER.</span>
            </h2>
            <p>{copy.description}</p>
            <a
              href={`mailto:${SITE.email}`}
              className="text-link contact-email"
            >
              <Mail size={18} aria-hidden="true" /> {SITE.email}
            </a>
            <ul className="contact-socials" aria-label="Social profiles">
              {SOCIAL_LINKS.filter(
                (link) => !link.href.startsWith("mailto:"),
              ).map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-link"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="contact-conversation">
            <button className="button button-secondary" type="button" aria-expanded={formOpen} aria-controls="contact-form-panel" onClick={() => setFormOpen(!formOpen)}><Mail size={18} /> Get in touch </button>
            <a href={PROFILE.resume} className="text-link" target="_blank" rel="noopener noreferrer">View resume <Download size={16} /></a>
          </div>
        </div>
          <div id="contact-form-panel" className="contact-form-panel" hidden={!formOpen}>
            <p
              id="contact-status"
              className={status === "error" ? "form-error" : "form-note"}
              ref={statusMessage}
              role="status"
              aria-live="polite"
              aria-atomic="true"
              tabIndex={-1}
            >
              {status === "success"
                ? copy.success
                : status === "error"
                  ? error
                  : pending
                    ? copy.pending
                    : ""}
            </p>
            {status === "success" ? (
              <div className="form-success">
                <CheckCircle2 size={24} aria-hidden="true" />
                <button
                  type="button"
                  className="button"
                  onClick={() => setStatus("idle")}
                >
                  <Send size={16} aria-hidden="true" /> {copy.another}
                </button>
              </div>
            ) : (
              <form
                className="contact-form"
                onSubmit={handleSubmit}
                aria-busy={pending}
                aria-describedby="contact-status"
              >
                <div className="field">
                  <label htmlFor="contact-name">{copy.name}</label>
                  <input
                    id="contact-name"
                    name="name"
                    autoComplete="name"
                    required
                    maxLength={CONTACT_LIMITS.name}
                    disabled={pending}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-email">{copy.email}</label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={CONTACT_LIMITS.email}
                    disabled={pending}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-message">{copy.message}</label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    required
                    maxLength={CONTACT_LIMITS.message}
                    disabled={pending}
                  />
                </div>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={pending}
                >
                  {pending ? (
                    <Loader2 size={18} aria-hidden="true" />
                  ) : status === "error" ? (
                    <RefreshCw size={18} aria-hidden="true" />
                  ) : (
                    <Send size={18} aria-hidden="true" />
                  )}
                  {pending
                    ? copy.pending
                    : status === "error"
                      ? copy.retry
                      : copy.submit}
                </button>
              </form>
            )}
          </div>
      </div>
    </section>
  );
}
