import React from "react";

export type ZentraLogoSize = "xs" | "sm" | "md" | "lg" | "xl" | number;

export interface ZentraLogoProps {
  /** "full" muestra isotipo + wordmark; "icon" muestra solo el isotipo */
  variant?: "full" | "icon";
  /** "auto" se adapta a Light/Dark Mode; "light" para fondos oscuros; "dark" para fondos claros */
  theme?: "auto" | "light" | "dark";
  /** Tamaño del isotipo ("xs" | "sm" | "md" | "lg" | "xl" o píxeles numéricos) */
  size?: ZentraLogoSize;
  /** Etiqueta secundaria opcional junto o debajo del wordmark (ej. "ERP SaaS") */
  subtitle?: string;
  /** Clases CSS adicionales */
  className?: string;
}

const SIZE_MAP: Record<Exclude<ZentraLogoSize, number>, { icon: number; text: string; sub: string; gap: string }> = {
  xs: { icon: 24, text: "text-sm", sub: "text-[8px]", gap: "gap-1.5" },
  sm: { icon: 30, text: "text-base", sub: "text-[9px]", gap: "gap-2" },
  md: { icon: 36, text: "text-lg", sub: "text-[10px]", gap: "gap-2.5" },
  lg: { icon: 44, text: "text-2xl", sub: "text-[10px]", gap: "gap-3" },
  xl: { icon: 52, text: "text-3xl", sub: "text-xs", gap: "gap-3.5" },
};

export function ZentraLogo({
  variant = "full",
  theme = "auto",
  size = "md",
  subtitle,
  className = "",
}: ZentraLogoProps) {
  const isNumeric = typeof size === "number";
  const preset = isNumeric ? SIZE_MAP.md : SIZE_MAP[size];
  const iconSize = isNumeric ? size : preset.icon;

  const textColorClass =
    theme === "light"
      ? "text-slate-50"
      : theme === "dark"
      ? "text-slate-900"
      : "text-slate-900 dark:text-slate-50";

  const subtitleColorClass =
    theme === "light"
      ? "text-blue-400"
      : theme === "dark"
      ? "text-blue-600"
      : "text-blue-600 dark:text-blue-400";

  const gradientId = React.useId();

  const iconElement = (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 shadow-sm"
      aria-hidden={variant === "full"}
      role={variant === "icon" ? "img" : undefined}
      aria-label={variant === "icon" ? "Zentra" : undefined}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill={`url(#${gradientId})`} />
      <path
        d="M10.5 11.5H28.5L22.5 17.5"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 22.5L11.5 28.5H29.5"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="17.2" y="17.2" width="5.6" height="5.6" rx="1.6" fill="#38BDF8" />
    </svg>
  );

  if (variant === "icon") {
    return <span className={`inline-flex items-center justify-center ${className}`}>{iconElement}</span>;
  }

  return (
    <span className={`inline-flex items-center ${preset.gap} select-none ${className}`}>
      {iconElement}
      <span className="flex flex-col leading-none text-left">
        <span className={`font-extrabold tracking-tight ${preset.text} ${textColorClass}`}>
          Zentra
        </span>
        {subtitle && (
          <span className={`font-bold uppercase tracking-widest mt-0.5 ${preset.sub} ${subtitleColorClass}`}>
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}

export default ZentraLogo;
