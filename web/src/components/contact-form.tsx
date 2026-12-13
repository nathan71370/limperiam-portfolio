"use client";

import { useActionState, useEffect, useRef } from "react";
import { submitContact, type ContactState } from "@/app/actions/contact";
import { useLang } from "@/components/lang-provider";
import { getDict } from "@/content/i18n";

const INITIAL: ContactState = { status: "idle" };

export function ContactForm() {
  const f = getDict(useLang()).contact.form;
  const [state, formAction, pending] = useActionState(submitContact, INITIAL);
  const mountedAt = useRef<number>(0);
  const elapsedInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    mountedAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (state.status === "ok") {
      formRef.current?.reset();
    }
  }, [state.status]);

  const handleSubmit = () => {
    // Set the hidden input's value synchronously *before* the form action reads FormData.
    // Using React state here would race: setState is async and the FormData snapshot
    // would still contain the previous (initial) value.
    if (elapsedInputRef.current) {
      elapsedInputRef.current.value = String(
        Math.round(performance.now() - mountedAt.current),
      );
    }
  };

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      className="form"
      noValidate
    >
      <div className="form-row">
        <label>
          <span>{f.name_label}</span>
          <input name="name" required className="field surface-field" />
          {state.fieldErrors?.name && (
            <p className="field-error">{state.fieldErrors.name[0]}</p>
          )}
        </label>
        <label>
          <span>{f.email_label}</span>
          <input
            name="email"
            type="email"
            required
            className="field surface-field"
          />
          {state.fieldErrors?.email && (
            <p className="field-error">{state.fieldErrors.email[0]}</p>
          )}
        </label>
      </div>

      <label>
        <span>{f.subject_label}</span>
        <input name="subject" className="field surface-field" />
      </label>

      <label>
        <span>{f.message_label}</span>
        <textarea
          name="message"
          required
          rows={6}
          className="textarea surface-field"
        />
        {state.fieldErrors?.message && (
          <p className="field-error">{state.fieldErrors.message[0]}</p>
        )}
      </label>

      {/* Honeypot — visually hidden but reachable by bots */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "-9999px",
          width: 1,
          height: 1,
          overflow: "hidden",
        }}
      >
        <label>
          Website
          <input
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </label>
      </div>

      <input
        ref={elapsedInputRef}
        type="hidden"
        name="elapsed_ms"
        defaultValue={0}
      />

      <div className="form-actions">
        <button type="submit" disabled={pending} className="btn">
          {pending ? f.submitting : f.submit}
        </button>
        {state.status === "ok" && (
          <span className="form-status" role="status">
            {f.success}
          </span>
        )}
        {state.status === "error" && state.error && (
          <span className="form-status field-error" role="alert">
            {state.error}
          </span>
        )}
      </div>
    </form>
  );
}
