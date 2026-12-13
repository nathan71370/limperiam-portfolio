import Link from "next/link";
import { getLang } from "@/lib/prefs";
import { TopBar } from "@/components/topbar";
import { Footer } from "@/components/sections/footer";

export default async function NotFound() {
  const fr = (await getLang()) === "fr";
  return (
    <>
      <TopBar />
      <main className="wrap lost">
        <span className="label">404</span>
        <h1>{fr ? "Page introuvable." : "Page not found."}</h1>
        <Link href="/" className="btn">
          {fr ? "Retour à l'accueil" : "Back to home"}
        </Link>
      </main>
      <Footer />
    </>
  );
}
