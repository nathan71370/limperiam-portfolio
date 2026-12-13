"use client";

import { createContext, useContext } from "react";
import type { Lang } from "@/content/i18n";

const LangContext = createContext<Lang>("fr");

/** The language is chosen on the server (cookie, else the browser's); this hands it to client components. */
export function LangProvider({
  lang,
  children,
}: {
  lang: Lang;
  children: React.ReactNode;
}) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}
