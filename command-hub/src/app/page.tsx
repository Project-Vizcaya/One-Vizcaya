// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { redirect } from "next/navigation";
import { currentSession } from "@/lib/api";

export default async function Home() {
  const s = await currentSession();
  redirect(!s ? "/login" : s.role === "responder" ? "/responder" : "/hub");
}
