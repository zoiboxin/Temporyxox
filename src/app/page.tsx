"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import { FullScreenLoader } from "@/components/oryxos/shared/full-screen-loader";

// Lazy-load every route-level component so the home route bundle stays
// small enough to compile inside the sandbox memory budget. Each of these
// imports a deep dependency tree (shadcn + radix + module-specific code)
// that would otherwise all be eagerly bundled into the `/` route chunk.
const OryxLanding = dynamic(
  () =>
    import("@/components/oryxos/landing/oryx-landing").then((m) => m.OryxLanding),
  { ssr: false, loading: () => <FullScreenLoader /> }
);
const MarketingPages = dynamic(
  () =>
    import("@/components/oryxos/landing/marketing-pages").then(
      (m) => m.MarketingPages
    ),
  { ssr: false, loading: () => <FullScreenLoader /> }
);
const AuthScreen = dynamic(
  () =>
    import("@/components/oryxos/auth/auth-screen").then((m) => m.AuthScreen),
  { ssr: false, loading: () => <FullScreenLoader /> }
);
const DashboardShell = dynamic(
  () =>
    import("@/components/oryxos/dashboard/dashboard-shell").then(
      (m) => m.DashboardShell
    ),
  { ssr: false, loading: () => <FullScreenLoader /> }
);
const CPanelApp = dynamic(
  () =>
    import("@/components/oryxos/cpanel/cpanel-app").then((m) => m.CPanelApp),
  { ssr: false, loading: () => <FullScreenLoader /> }
);

const ModuleSelectionPage = dynamic(
  () =>
    import("@/components/oryxos/auth/module-selection-page").then(
      (m) => m.ModuleSelectionPage
    ),
  { ssr: false, loading: () => <FullScreenLoader /> }
);
const ForgotPasswordPage = dynamic(
  () =>
    import("@/components/oryxos/auth/forgot-password-page").then(
      (m) => m.ForgotPasswordPage
    ),
  { ssr: false, loading: () => <FullScreenLoader /> }
);

const MARKETING_VIEWS = ["products", "pricing", "solutions", "company", "contact", "blog", "careers", "support", "community", "resources", "terms", "privacy"];

export default function Page() {
  const view = useAppStore((s) => s.view);
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const setView = useAppStore((s) => s.setView);
  const [booting, setBooting] = useState(true);

  // Restore session on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.get<{ user: any }>("/api/auth/session");
        if (!active) return;
        if (data?.user) {
          setUser(data.user);
          // If already logged in and on landing/auth, go to dashboard
          const stored = useAppStore.getState().view;
          if (stored === "landing" || stored === "signin" || stored === "signup" || stored === "module-selection" || stored === "forgot-password") {
            setView("dashboard");
          }
        } else {
          // Session cookie is dead (expired, cleared, or invalidated).
          // The zustand store rehydrates a cached user from localStorage —
          // without this check the app renders a "ghost" logged-in shell
          // while every authed API returns 401 "Not authenticated".
          if (useAppStore.getState().user) {
            setUser(null);
            const stored = useAppStore.getState().view;
            if (stored === "dashboard" || stored === "cpanel") {
              setView("signin");
            }
          }
        }
      } catch {
        /* ignore */
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Sync view to URL hash for shareability (cpanel_app etc.)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash.replace(/^#\/?/, "");
    if (hash === "cpanel_app" || hash === "cpanel") {
      if (user) setView("cpanel");
    }
    // Also pick up ?view=X query param (e.g. /?view=blog&blog=slug for shareable
    // marketing deep-links opened in a new tab).
    const params = new URLSearchParams(window.location.search);
    const qv = params.get("view");
    if (qv && MARKETING_VIEWS.includes(qv)) {
      setView(qv as typeof view);
    } else if (qv === "signin" || qv === "signup" || qv === "landing") {
      setView(qv);
    }
  }, [user, setView, view]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onHash = () => {
      const hash = window.location.hash.replace(/^#\/?/, "");
      if (hash === "cpanel_app" || hash === "cpanel") {
        if (user) setView("cpanel");
      } else if (hash === "signin") {
        setView("signin");
      } else if (hash === "signup") {
        setView("signup");
      } else if (hash === "dashboard" && user) {
        setView("dashboard");
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [user, setView]);

  if (booting) {
    return <FullScreenLoader />;
  }

  // Guard: dashboard & cpanel require auth
  if ((view === "dashboard" || view === "cpanel") && !user) {
    return <AuthScreen mode="signin" />;
  }

  // Module selection page (pre-signup)
  if (view === "module-selection") {
    return <ModuleSelectionPage />;
  }

  // Forgot password page
  if (view === "forgot-password") {
    return <ForgotPasswordPage />;
  }

  if (view === "signin" || view === "signup") {
    if (user) {
      return <DashboardShell />;
    }
    return <AuthScreen mode={view} />;
  }

  if (view === "dashboard" && user) {
    return <DashboardShell />;
  }

  if (view === "cpanel" && user) {
    return <CPanelApp />;
  }

  // Marketing pages — public, no auth required
  if (MARKETING_VIEWS.includes(view)) {
    return <MarketingPages />;
  }

  return <OryxLanding />;
}
