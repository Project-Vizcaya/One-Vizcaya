// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { parsePagasaProduct, type PagasaProduct } from "@/lib/pagasa";

/**
 * Live view of pagasa_products/nueva_vizcaya — the same document mobile reads.
 * While official PAGASA data is switched off (D3.2) `product` is null, so no
 * page shows PAGASA data; `enabled` is the server's mirror of the switch.
 */
export function usePagasaProduct() {
  const [product, setProduct] = useState<PagasaProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return onSnapshot(
      doc(db, "pagasa_products", "nueva_vizcaya"),
      (snap) => {
        setProduct(snap.exists() ? parsePagasaProduct(snap.data()) : null);
        setError(null);
        setLoading(false);
      },
      (e) => {
        setProduct(null);
        setError(e.message);
        setLoading(false);
      },
    );
  }, []);

  const enabled = product?.enabled ?? null;
  return { product: enabled === false ? null : product, enabled, loading, error };
}

/**
 * Whether official PAGASA data is switched on: config/weather
 * .pagasaMobileEnabled, which admins can read (absent = off). Viewers who
 * can't read config (barangay admins) get the server's mirror instead.
 * null = not known yet.
 */
export function usePagasaFeedEnabled(mirror: boolean | null): boolean | null {
  const [cfg, setCfg] = useState<boolean | null>(null);
  useEffect(() => onSnapshot(
    doc(db, "config", "weather"),
    (snap) => setCfg(snap.get("pagasaMobileEnabled") === true),
    () => setCfg(null),
  ), []);
  return cfg ?? mirror;
}
