// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/landing/LandingPage";

// Public landing page for residents. The admin/LGU console stays behind
// /login and /dashboard.
export const Route = createFileRoute("/")({
  component: LandingPage,
});
