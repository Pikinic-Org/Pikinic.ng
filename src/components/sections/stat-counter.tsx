"use client";

import { useEffect, useRef, useState } from "react";

function easeOutExpo(t: number) {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

// Shows the real number from the first render (server HTML, link previews, screenshots, slow phones).
// The count-up plays only when the counter starts below the screen and the visitor scrolls to it,
// so it never sits at 0 where anyone can see it.
export function StatCounter({
  value,
  prefix = "",
  suffix = "",
  duration = 1600,
}: {
  value: string;
  prefix?: string;
  suffix?: string;
  duration?: number;
}) {
  const target = Number(value.replace(/[^0-9]/g, ""));
  const [display, setDisplay] = useState(target);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || !target || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen or scrolled past: keep the real number, no animation.
    if (node.getBoundingClientRect().top < window.innerHeight) return;

    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();

        const start = performance.now();
        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          setDisplay(Math.round(target * easeOutExpo(progress)));
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, duration]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}
