export type Lang = "fr" | "en";

/** Cookie that keeps the chosen language, read on the server. */
export const LANG_COOKIE = "lang";

/** First language of an Accept-Language header that is French or English; English when neither is there. */
export function pickLang(accepted: string): Lang {
  for (const part of accepted.split(",")) {
    const tag = part.trim().toLowerCase();
    if (tag.startsWith("fr")) return "fr";
    if (tag.startsWith("en")) return "en";
  }
  return "en";
}

export type I18nDict = {
  locale: Lang;
  brand: string;
  nav: {
    label: string;
    about: string;
    work: string;
    stack: string;
    contact: string;
  };
  hero: {
    available: string;
    headline_pre: string;
    headline_em: string;
    headline_post: string;
    headline_post2: string;
    sub: string;
    cta_primary: string;
    cta_secondary: string;
    place: string;
  };
  about: {
    kicker: string;
    headline_pre: string;
    headline_em: string;
    headline_post: string;
    lede: string;
    pillars: Array<{ k: string; t_pre: string; t_em: string; d: string }>;
  };
  work: {
    kicker: string;
    headline_pre: string;
    headline_em: string;
    headline_post: string;
    sub: string;
  };
  stack: {
    kicker: string;
    headline_pre: string;
    headline_em: string;
    sub: string;
  };
  contact: {
    kicker: string;
    headline_pre: string;
    headline_em: string;
    sub: string;
    email: string;
    links: Array<{ l: string; h: string }>;
    copy_label: string;
    copied_label: string;
    form: {
      name_label: string;
      email_label: string;
      subject_label: string;
      message_label: string;
      submit: string;
      submitting: string;
      success: string;
      cal_cta: string;
    };
  };
  legal: {
    kicker: string;
    headline_pre: string;
    headline_em: string;
    sub: string;
    rows: Array<{ l: string; v: string }>;
    link: { l: string; h: string };
  };
  footer: { brand: string; tagline: string; colophon: string };
};

export const FR: I18nDict = {
  locale: "fr",
  brand: "limperiam",
  nav: {
    label: "Sections",
    about: "Approche",
    work: "Travaux",
    stack: "Stack",
    contact: "Contact",
  },
  hero: {
    available: "Disponible",
    headline_pre: "Du code ",
    headline_em: "propre,",
    headline_post: " orienté",
    headline_post2: "backend.",
    sub: "Nathan Mercier — freelance derrière Limperiam. Java, Spring, Python, SvelteKit, iOS. Banque, conformité, produits grand public.",
    cta_primary: "Voir les travaux",
    cta_secondary: "Écrire un mail",
    place: "pour de nouvelles missions · Anglefort / Annecy, télétravail",
  },
  about: {
    kicker: "Approche",
    headline_pre: "Backend ",
    headline_em: "d'abord,",
    headline_post: " interface ensuite.",
    lede: "Sept ans à écrire des règles métier dans des environnements denses — banque, déclaratif environnemental, prestation sociale. Quand un domaine est complexe, le code doit être lisible, le test doit raconter la règle, et l'automatisation doit rendre l'humain au métier.",
    pillars: [
      {
        k: "01",
        t_pre: "Java, Spring, ",
        t_em: "TDD.",
        d: "Sept années de production, dont trois en banque. À l'aise avec les contraintes réglementaires, les volumes, et la dette technique qu'on ne peut pas réécrire.",
      },
      {
        k: "02",
        t_pre: "Frontends ",
        t_em: "sobres.",
        d: "Vue, SvelteKit, React. Un design system suivi à la lettre. Pas de fioritures — la clarté est une fonctionnalité.",
      },
      {
        k: "03",
        t_pre: "Apps ",
        t_em: "mobiles.",
        d: "iOS natif avec Firebase, déjà publiées sur l'App Store. Backend Python pour les pipelines maison.",
      },
    ],
  },
  work: {
    kicker: "Travaux sélectionnés",
    headline_pre: "Cinq ans de ",
    headline_em: "missions",
    headline_post: " en production.",
    sub: "Du Crédit Agricole à un app store grand public — voici les terrains.",
  },
  stack: {
    kicker: "Stack",
    headline_pre: "Outils ",
    headline_em: "courants.",
    sub: "Sept ans à les utiliser en production, pas seulement à les essayer.",
  },
  contact: {
    kicker: "Contact",
    headline_pre: "Une mission, ",
    headline_em: "une question ?",
    sub: "Je réponds en moins de 24 h les jours ouvrés.",
    email: "nathanmercier@limperiam.com",
    links: [
      {
        l: "LinkedIn",
        h: "https://www.linkedin.com/in/nathan-mercier-47280713a/",
      },
      { l: "GitHub", h: "https://github.com/nathan71370" },
      {
        l: "Walky Doggy",
        h: "https://apps.apple.com/fr/app/walky-doggy/id6759481327?l=en-GB",
      },
    ],
    copy_label: "Copier",
    copied_label: "Copié",
    form: {
      name_label: "Nom",
      email_label: "Email",
      subject_label: "Sujet (optionnel)",
      message_label: "Message",
      submit: "Envoyer",
      submitting: "Envoi…",
      success: "Message envoyé. Merci.",
      cal_cta: "Réserver un créneau",
    },
  },
  legal: {
    kicker: "Mentions légales",
    headline_pre: "L'entreprise, ",
    headline_em: "en clair.",
    sub: "Les informations publiques sont consultables sur l'Annuaire des Entreprises.",
    rows: [
      { l: "Raison sociale", v: "Limperiam" },
      { l: "SIREN", v: "980 716 781" },
      { l: "Dirigeant", v: "Nathan Mercier" },
      { l: "Siège social", v: "14 rue Bausset, 75015 Paris" },
      { l: "Activité", v: "Programmation informatique (62.01Z)" },
      { l: "Hébergement du site", v: "Statique — fichier autonome" },
    ],
    link: {
      l: "Voir sur annuaire-entreprises.data.gouv.fr",
      h: "https://annuaire-entreprises.data.gouv.fr/entreprise/limperiam-980716781",
    },
  },
  footer: {
    brand: "limperiam",
    tagline: "freelance fullstack — Anglefort",
    colophon: "Direction éditoriale & code · Nathan Mercier · 2026",
  },
};

export const EN: I18nDict = {
  locale: "en",
  brand: "limperiam",
  nav: {
    label: "Sections",
    about: "Approach",
    work: "Work",
    stack: "Stack",
    contact: "Contact",
  },
  hero: {
    available: "Available",
    headline_pre: "Clean ",
    headline_em: "code,",
    headline_post: " backend",
    headline_post2: "first.",
    sub: "Nathan Mercier — freelance under Limperiam. Java, Spring, Python, SvelteKit, iOS. Banking, compliance, consumer apps.",
    cta_primary: "See work",
    cta_secondary: "Write an email",
    place: "for new engagements · Anglefort / Annecy area, remote",
  },
  about: {
    kicker: "Approach",
    headline_pre: "Backend ",
    headline_em: "first,",
    headline_post: " interface next.",
    lede: "Seven years writing business rules in dense domains — banking, environmental reporting, social benefits. When a domain is complex, the code must read, the test must tell the rule, and automation must hand work back to the people who own it.",
    pillars: [
      {
        k: "01",
        t_pre: "Java, Spring, ",
        t_em: "TDD.",
        d: "Seven years in production, three of them in banking. Comfortable with regulation, throughput, and the technical debt you can't just rewrite.",
      },
      {
        k: "02",
        t_pre: "Quiet ",
        t_em: "frontends.",
        d: "Vue, SvelteKit, React. Design systems followed to the letter. No fluff — clarity is a feature.",
      },
      {
        k: "03",
        t_pre: "Mobile ",
        t_em: "apps.",
        d: "Native iOS with Firebase, already on the App Store. Python on the backend for the in-house pipelines.",
      },
    ],
  },
  work: {
    kicker: "Selected work",
    headline_pre: "Five years of ",
    headline_em: "engagements",
    headline_post: " in production.",
    sub: "From Crédit Agricole to a consumer app store — here's the ground.",
  },
  stack: {
    kicker: "Stack",
    headline_pre: "Daily ",
    headline_em: "tools.",
    sub: "Seven years using them in production, not just trying them out.",
  },
  contact: {
    kicker: "Contact",
    headline_pre: "A mission, ",
    headline_em: "a question?",
    sub: "I reply within 24 h on business days.",
    email: "nathanmercier@limperiam.com",
    links: [
      {
        l: "LinkedIn",
        h: "https://www.linkedin.com/in/nathan-mercier-47280713a/",
      },
      { l: "GitHub", h: "https://github.com/nathan71370" },
      {
        l: "Walky Doggy",
        h: "https://apps.apple.com/fr/app/walky-doggy/id6759481327?l=en-GB",
      },
    ],
    copy_label: "Copy",
    copied_label: "Copied",
    form: {
      name_label: "Name",
      email_label: "Email",
      subject_label: "Subject (optional)",
      message_label: "Message",
      submit: "Send",
      submitting: "Sending…",
      success: "Message sent. Thanks.",
      cal_cta: "Book a slot",
    },
  },
  legal: {
    kicker: "Legal",
    headline_pre: "The company, ",
    headline_em: "on record.",
    sub: "Public records are available on the French business directory.",
    rows: [
      { l: "Legal name", v: "Limperiam" },
      { l: "SIREN", v: "980 716 781" },
      { l: "Director", v: "Nathan Mercier" },
      { l: "Registered office", v: "14 rue Bausset, 75015 Paris" },
      { l: "Activity", v: "Computer programming (62.01Z)" },
      { l: "Hosting", v: "Static — self-contained file" },
    ],
    link: {
      l: "View on annuaire-entreprises.data.gouv.fr",
      h: "https://annuaire-entreprises.data.gouv.fr/entreprise/limperiam-980716781",
    },
  },
  footer: {
    brand: "limperiam",
    tagline: "freelance fullstack — Anglefort",
    colophon: "Editorial direction & code · Nathan Mercier · 2026",
  },
};

export const I18N: Record<Lang, I18nDict> = { fr: FR, en: EN };

export function getDict(lang: Lang): I18nDict {
  return I18N[lang];
}
