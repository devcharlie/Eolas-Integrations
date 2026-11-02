"use client";

import { useEffect, useRef, useState } from "react";

export function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // Everything on the inner pages sits inside a Reveal, so anything that stops the
    // observer firing leaves the page looking empty rather than merely unanimated.
    // Each guard below is a case where that happened or could happen.
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    // A background or zero-height viewport reports innerHeight 0, and an observer against
    // it never intersects. Show the content instead of animating it.
    const viewportHeight = window.innerHeight;
    if (!viewportHeight) {
      setVisible(true);
      return;
    }

    // Already on screen at mount, including anything above the current scroll position
    // after a client-side navigation that restored scroll.
    const rect = node.getBoundingClientRect();
    if (rect.top < viewportHeight && rect.bottom > 0) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.14, rootMargin: "0px 0px -40px 0px" });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className={`reveal ${visible ? "is-visible" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}
