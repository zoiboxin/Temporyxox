"use client";

import { cn } from "@/lib/utils";

export function OryxLogo({
  className,
  size = 32,
  showText = true,
  textClassName,
}: {
  className?: string;
  size?: number;
  showText?: boolean;
  textClassName?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-gradient-to-br from-[#0078D4] to-[#005a9e] text-white shadow-md"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 32 32"
          width={size * 0.62}
          height={size * 0.62}
          fill="none"
        >
          <path
            d="M16 4C9.4 4 4 9.4 4 16s5.4 12 12 12 12-5.4 12-12S22.6 4 16 4zm0 4c1.6 0 3.1.4 4.4 1.2L16 13.2 11.6 9.2C12.9 8.4 14.4 8 16 8zm-6.8 4.4L13.2 16l-4 4.4C8.4 19.1 8 17.6 8 16s.4-3.1 1.2-4.4zM16 24c-1.6 0-3.1-.4-4.4-1.2L16 18.8l4.4 4C19.1 23.6 17.6 24 16 24zm6.8-4.4L18.8 16l4-4.4c.8 1.3 1.2 2.8 1.2 4.4s-.4 3.1-1.2 4.4z"
            fill="currentColor"
          />
        </svg>
      </div>
      {showText && (
        <span
          className={cn(
            "text-[17px] font-bold tracking-tight text-foreground",
            textClassName
          )}
        >
          Oryx<span className="text-primary">OS</span>
        </span>
      )}
    </div>
  );
}
