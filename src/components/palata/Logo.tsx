import React from "react";
import { BRAND } from "@/lib/brand";

/**
 * The mark and the wordmark. The mark is a hospital cross inside a rounded blue square,
 * with a small dot where a camera's light would be; the wordmark is the name in lower
 * case with a blue full stop.
 */
export function Mark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg className={"ph-mark-svg " + className} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="ph-mark-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b8cff" />
          <stop offset="1" stopColor="#1257d6" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#ph-mark-g)" />
      <path d="M13.2 8.5h5.6v4.7h4.7v5.6h-4.7v4.7h-5.6v-4.7H8.5v-5.6h4.7z" fill="#fff" />
      <circle cx="24.6" cy="7.4" r="2.3" fill="#9fe3ff" stroke="#1d6cf0" strokeWidth="1.2" />
    </svg>
  );
}

export default function Logo({ size = 30, tone = "ink" }: { size?: number; tone?: "ink" | "light" }) {
  return (
    <span className={"ph-logo ph-logo--" + tone}>
      <Mark size={size} />
      <span className="ph-logo__word">
        {BRAND.toLowerCase()}
        <i>.</i>
      </span>
    </span>
  );
}
