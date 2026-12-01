// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { createFileRoute, Navigate, Outlet, useRouterState } from "@tanstack/react-router";
import { AppLayout, AUDITOR_PAGES } from "@/components/layout/AppLayout";
import { useAuthStore } from "@/stores/authStore";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/dashboard")({
  component: DashboardLayout,
});

function DashboardLayout() {
  useAuth(); // auth listener (not global, so public pages skip Firebase)
  const { user, isLoading } = useAuthStore();
  const path = useRouterState({ select: (s) => s.location.pathname });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    window.location.replace("/login");
    return null;
  }

  // The read-only Auditor has the Audit Log and Analytics only.
  if (user.role === "auditor" && !AUDITOR_PAGES.includes(path.replace(/\/$/, ""))) {
    return <Navigate to="/dashboard/audit" replace />;
  }

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}
