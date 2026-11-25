import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="admin-root grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm rounded-3xl border border-black/5 bg-white p-7 shadow-[0_20px_60px_-30px_rgb(15_26_43/0.35)]">
        <p className="meta-label text-ink-soft">Polaris · backstage</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          Welcome <span className="serif-accent">back</span>
        </h1>
        <p className="mt-1 mb-6 text-sm text-ink-soft">Only the owner can sign in here.</p>
        <LoginForm />
      </div>
    </main>
  );
}
