import type { Metadata } from "next";
import { BackstageWorld } from "@/components/admin/BackstageWorld";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="admin-root backstage grid min-h-dvh place-items-center px-4">
      <BackstageWorld />
      <div className="glass-sheet w-full max-w-sm p-7">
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
