import type { Metadata, Viewport } from "next";
import { bootScript } from "@azrodorza/inkrr";
import "./globals.css";
import { getLang } from "@/lib/prefs";
import { InlineScript } from "@/components/inline-script";
import { LangProvider } from "@/components/lang-provider";

export const metadata: Metadata = {
  title: "limperiam — Nathan Mercier · Fullstack Developer",
  description:
    "Nathan Mercier — freelance fullstack developer (backend-oriented). Java, Spring, Python, SvelteKit, iOS. Anglefort, remote.",
  metadataBase: new URL("https://limperiam.com"),
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = await getLang();
  return (
    // suppressHydrationWarning: the inline script below sets data-theme before React loads.
    <html lang={lang} suppressHydrationWarning>
      <head>
        {/* Theme only: the language comes from a cookie, read on the server. */}
        <InlineScript html={bootScript("limperiam", { lang: false })} />
      </head>
      <body>
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
