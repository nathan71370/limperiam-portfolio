import { Kicker } from "@/components/kicker";
import { LoginForm } from "./login-form";

export const metadata = {
  title: "Connexion — admin · limperiam",
};

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-paper px-6">
      <div className="w-full max-w-md rounded-2xl bg-surface border border-line p-8">
        <Kicker>ADMIN</Kicker>
        <h1 className="mt-4 font-display font-extrabold tracking-[-0.03em] text-ink text-[32px] leading-[1.1]">
          Connexion
        </h1>
        <p className="mt-2 text-[14px] text-muted">
          Accès réservé à l&apos;administrateur du portfolio.
        </p>
        <div className="mt-6">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
