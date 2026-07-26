"use client";

import { useEffect, useState } from "react";

export type AuthState = {
  loading: boolean;
  authenticated: boolean;
  userId?: string | null;
  email?: string | null;
  name?: string | null;
  plan?: "free" | "pro";
  planKind?: "monthly" | "annual" | null;
  expiresAt?: string | null;
};

// Lightweight client auth state from /api/auth/me (session cookie).
export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ loading: true, authenticated: false });

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "include" })
      .then(
        (r) =>
          r.json() as Promise<{
            authenticated?: boolean;
            userId?: string;
            email?: string;
            name?: string;
            plan?: "free" | "pro";
            planKind?: "monthly" | "annual" | null;
            expiresAt?: string | null;
          }>,
      )
      .then((d) => {
        if (!active) return;
        setState({
          loading: false,
          authenticated: Boolean(d.authenticated),
          userId: d.userId,
          email: d.email,
          name: d.name,
          plan: d.plan,
          planKind: d.planKind,
          expiresAt: d.expiresAt,
        });
      })
      .catch(() => active && setState({ loading: false, authenticated: false }));
    return () => {
      active = false;
    };
  }, []);

  return state;
}

export async function signOut(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => {});
  window.location.reload();
}
