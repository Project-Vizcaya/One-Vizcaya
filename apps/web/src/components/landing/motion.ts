// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";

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

/** A list item's place in a staggered entrance (CSS reads --i). */
export const order = (i: number) => ({ "--i": i }) as CSSProperties;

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

/** Scroll reveal: [data-reveal] elements still below the fold start hidden and
 *  fade up into place as they scroll into view. What is already on screen or
 *  above is never hidden, and nothing is hidden with reduced motion or if this
 *  script does not run. */
export function useScrollReveal(reduce: boolean) {
  useLayoutEffect(() => {
    if (reduce) return;
    const els = [...document.querySelectorAll<HTMLElement>(".site [data-reveal]")]
      .filter((el) => el.getBoundingClientRect().top > window.innerHeight);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.remove("reveal-wait"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px" });
    for (const el of els) { el.classList.add("reveal-wait"); io.observe(el); }
    return () => { io.disconnect(); for (const el of els) el.classList.remove("reveal-wait"); };
  }, [reduce]);
}
