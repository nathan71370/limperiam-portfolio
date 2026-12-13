"use client";

import { useLang } from "@/components/lang-provider";
import { getDict } from "@/content/i18n";
import { CopyEmail } from "@/components/copy-email";
import { ContactForm } from "@/components/contact-form";

const CALCOM_LINK = process.env.NEXT_PUBLIC_CALCOM_LINK;

export function Contact() {
  const c = getDict(useLang()).contact;

  return (
    <section className="band" id="contact">
      <div className="wrap">
        <div className="band-head">
          <span className="label">{c.kicker}</span>
          <h2 className="h2">
            {c.headline_pre}
            <span className="soft">{c.headline_em}</span>
          </h2>
          <p className="sub">{c.sub}</p>
        </div>

        <div className="contact-grid">
          <div>
            <div className="email-row">
              <a href={`mailto:${c.email}`} className="email-mega">
                {c.email}
              </a>
              <CopyEmail
                email={c.email}
                copyLabel={c.copy_label}
                copiedLabel={c.copied_label}
              />
            </div>
            <ul className="elsewhere">
              {c.links.map((lk) => (
                <li key={lk.l}>
                  <a href={lk.h} target="_blank" rel="noreferrer noopener">
                    {lk.l}
                    <span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
            {CALCOM_LINK && (
              <a
                href={`https://cal.com/${CALCOM_LINK}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-quiet contact-cal"
              >
                {c.form.cal_cta}
                <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
          <div className="surface-block">
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
