"use client";

import { useEffect, useRef, useState } from "react";

/**
 * AnimatedCounter — smoothly counts from 0 to the target value when it comes into view.
 * Handles currency ($), percentages (%), and plain numbers.
 */
export function AnimatedCounter({
  value,
  duration = 1200,
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
  style,
}: {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const start = performance.now();
          const animate = (now: number) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(value * eased);
            if (progress < 1) {
              requestAnimationFrame(animate);
            } else {
              setDisplay(value);
            }
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value, duration]);

  const formatted = display.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span ref={ref} className={className} style={style}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Parses a display string like "$55K", "248", "32%", "−5" into a number + prefix/suffix.
 * Returns null if it can't parse (e.g., "—").
 */
export function parseDisplayValue(display: string): {
  value: number;
  prefix: string;
  suffix: string;
  decimals: number;
} | null {
  if (!display || display === "—" || display.includes("needs") || display.includes("all clear"))
    return null;

  let prefix = "";
  let suffix = "";
  let numStr = display;

  // Extract prefix ($)
  if (numStr.startsWith("$")) {
    prefix = "$";
    numStr = numStr.slice(1);
  }

  // Extract suffix (K, %, etc.)
  const match = numStr.match(/^([\d.,-]+)(.*)$/);
  if (!match) return null;
  numStr = match[1];
  suffix = match[2];

  let value: number;
  if (suffix.toUpperCase().includes("K")) {
    value = parseFloat(numStr) * 1000;
    suffix = suffix.replace(/[Kk]/g, "");
    suffix = "K" + suffix;
    // Show as e.g. $55K not $55,000
    return { value: parseFloat(numStr), prefix, suffix, decimals: 0 };
  } else {
    value = parseFloat(numStr.replace(/,/g, ""));
  }

  if (isNaN(value)) return null;
  const decimals = numStr.includes(".") ? numStr.split(".")[1].length : 0;
  return { value, prefix, suffix, decimals };
}
