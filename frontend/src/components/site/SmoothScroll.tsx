"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { prefersLessMotion } from "@/lib/motion";

// Eases the mouse wheel on the public pages. The browser still does the scrolling, so keys, links, and screen readers
// work as usual. Visitors who prefer less motion keep the normal wheel.
export function SmoothScroll() {
  useEffect(() => {
    if (prefersLessMotion()) return;

    const lenis = new Lenis({ stopInertiaOnNavigate: true });
    const update = (seconds: number) => lenis.raf(seconds * 1000);
    // Lenis and GSAP share one clock, so animations that follow the scroll do not lag behind it.
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    // The page changes its height when data arrives, and every animation further down then starts at another place.
    const pageSize = new ResizeObserver(() => ScrollTrigger.refresh(true));
    pageSize.observe(document.body);

    return () => {
      pageSize.disconnect();
      gsap.ticker.remove(update);
      lenis.destroy();
    };
  }, []);

  return null;
}
