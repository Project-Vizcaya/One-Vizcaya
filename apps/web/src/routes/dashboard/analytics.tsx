// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";
import { StatsGrid } from "@/components/dashboard/StatsGrid";
import { ResponseTimeline } from "@/components/analytics/ResponseTimeline";
import { SlaSettingsCard } from "@/components/analytics/SlaSettingsCard";
import { useReports } from "@/hooks/useReports";
import { useAnalyticsSummary } from "@/hooks/useAnalyticsSummary";
import { useAuthStore } from "@/stores/authStore";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/dashboard/analytics")({
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { getEffectiveMunicipality, user } = useAuthStore();
  const municipality = getEffectiveMunicipality();
  const { reports, loading: reportsLoading } = useReports(municipality);
  // The read-only Auditor gets the same figures as summaries from the server,
  // without personal data; it reads no report (project lead, round 2).
  const isAuditor = user?.role === "auditor";
  const { summary, loading: summaryLoading, error } = useAnalyticsSummary(municipality, isAuditor);
  const loading = isAuditor ? summaryLoading : reportsLoading;
  // Props for each part: the reports, or the Auditor's summary.
  const data = isAuditor ? (summary ? { summary } : null) : { reports };

  return (
    <div className="p-3 sm:p-5 lg:p-6 space-y-5 max-w-[1600px] mx-auto">
      <div className="flex items-start justify-between gap-4 pb-3 border-b">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <div className="h-1 w-4 rounded bg-[hsl(var(--gov-green-800))]" />
            <h1 className="text-lg font-bold tracking-tight">Analytics & Trends</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            {municipality ? `Municipality of ${municipality}` : "Province of Nueva Vizcaya"} · Report statistics and performance
          </p>
          {isAuditor && summary && (
            <p className="text-xs text-muted-foreground mt-0.5">
              Summary without personal data, as of {new Date(summary.generatedAt).toLocaleTimeString("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" })}.
            </p>
          )}
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs font-semibold text-foreground">{user?.name}</p>
          <p className="text-xs text-muted-foreground">{new Date().toLocaleDateString("en-PH", { weekday: "short", year: "numeric", month: "short", day: "numeric" })}</p>
        </div>
      </div>

      {isAuditor && error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>
      )}

      {loading ? (
        <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 sm:h-24" />)}
        </div>
      ) : data && (
        <StatsGrid reports={data.reports} stats={data.summary} />
      )}

      {!loading && data && <ResponseTimeline reports={data.reports} timeline={data.summary?.timeline} />}

      <SlaSettingsCard />

      <Card>
        <CardHeader className="pb-2 border-b">
          <div className="flex items-center gap-2">
            <div className="h-1 w-4 rounded bg-[hsl(var(--gov-green-800))]" />
            <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Report Trends & Breakdown</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {loading ? <Skeleton className="h-80 w-full" /> : data && <AnalyticsCharts reports={data.reports} summary={data.summary} />}
        </CardContent>
      </Card>
    </div>
  );
}
