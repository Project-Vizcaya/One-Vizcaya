// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/firebase";
import { errorMessage } from "@/lib/callableError";

/** Median, mean and count of durations, in hours. */
export interface HourStats { median: number; mean: number; n: number }

// The Analytics page's figures for the read-only Auditor, computed by
// getAnalyticsSummary (apps/functions/reports/analytics.js) with no personal
// data: the Auditor reads no report document (project lead, round 2).
export interface AnalyticsSummary {
  total: number;
  criticalOpen: number;
  ongoing: number;
  resolved: number;
  unassigned: number;
  overdue: number;
  byCategory: Record<string, number>;
  byStatus: Record<string, number>;
  byMunicipality: Record<string, number>;
  /** Reports per day, "YYYY-MM-DD" in Manila time, for the last 13 weeks. */
  daily: Record<string, number>;
  timeline: { response: HourStats | null; referral: HourStats | null; resolution: HourStats | null };
  generatedAt: number;
}

const getAnalyticsSummary = httpsCallable<{ municipality: string | null }, AnalyticsSummary>(
  functions, "getAnalyticsSummary");

/** The summary for `municipality` (null = province view), loaded once per scope while `enabled`. */
export function useAnalyticsSummary(municipality: string | null, enabled: boolean) {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(enabled);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    setLoading(true);
    setError(null);
    getAnalyticsSummary({ municipality })
      .then((r) => { if (live) setSummary(r.data); })
      .catch((e) => { if (live) setError(errorMessage(e, "Couldn't load Analytics. Try again.")); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [municipality, enabled]);

  return { summary, loading, error };
}
