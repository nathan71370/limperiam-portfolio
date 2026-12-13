import "server-only";
import { cookies, headers } from "next/headers";
import { LANG_COOKIE, pickLang, type Lang } from "@/content/i18n";

/** The stored choice first, else the browser's language (French for French speakers, English for everyone else). */
export async function getLang(): Promise<Lang> {
  const stored = (await cookies()).get(LANG_COOKIE)?.value;
  if (stored === "fr" || stored === "en") return stored;
  const accepted = (await headers()).get("accept-language") ?? "";
  return pickLang(accepted);
}
