// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useState, type RefObject } from "react";

// When the landing page may move (fix 1.1). CSS does the moving; these hooks
// only decide when. No animation library.

const REDUCE = "(prefers-reduced-motion: reduce)";

/** True when the visitor's system asks for less motion (follows changes live). */
export function useReducedMotion() {
  const [reduce, setReduce] = useState(() => window.matchMedia(REDUCE).matches);
  useEffect(() => {
    const mq = window.matchMedia(REDUCE);
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduce;
}

/** True while the element is at least partly on screen and the browser tab is visible. */
export function useOnScreen(ref: RefObject<Element | null>) {
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(() => !document.hidden);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", onVisibility); };
  }, [ref]);
  return inView && tabVisible;
}
