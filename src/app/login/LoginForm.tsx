"use client";
import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  // Mark both fields (the message never says which one was wrong) until the next try.
  const invalid = Boolean(state.error) && !pending;

  return (
    <form action={action} className="space-y-4" noValidate>
      <label className="block">
        <span className="text-sm font-medium text-ink">Email</span>
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "login-error" : undefined}
          className="admin-input mt-1.5"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "login-error" : undefined}
          className="admin-input mt-1.5"
        />
      </label>
      {state.error && (
        <p id="login-error" role="alert" className="appear rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} aria-busy={pending} className="admin-btn-primary w-full">
        {pending && (
          <svg aria-hidden viewBox="0 0 16 16" className="size-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M8 2a6 6 0 1 1-6 6" />
          </svg>
        )}
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
