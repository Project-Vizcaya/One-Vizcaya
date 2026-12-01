// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useState } from "react";
import {
  collection, query, orderBy, onSnapshot,
  addDoc, updateDoc, deleteDoc, doc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { actorStamp } from "@/lib/actorStamp";
import type { Responder } from "@/types";

export function useResponders() {
  const [responders, setResponders] = useState<Responder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "responders"), orderBy("name"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setResponders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Responder, "id">) })));
        setLoading(false);
      },
      (err) => {
        console.error("Responders error:", err);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  return { responders, loading };
}

export async function saveResponder(data: Omit<Responder, "id">, existingId?: string) {
  if (existingId) {
    await updateDoc(doc(db, "responders", existingId), { ...data, ...actorStamp() });
  } else {
    await addDoc(collection(db, "responders"), { ...data, verified: false, ...actorStamp() });
  }
}

// Stamped first, so the audit log can name who removed it (a delete itself
// carries no author).
export async function deleteResponder(id: string) {
  await updateDoc(doc(db, "responders", id), actorStamp());
  await deleteDoc(doc(db, "responders", id));
}

