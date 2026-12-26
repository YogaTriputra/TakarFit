interface BrandLogoProps {
  size?: "sm" | "md";
}

export function BrandLogo({ size = "md" }: BrandLogoProps) {
  const iconSize = size === "sm" ? 20 : 24;
  const textClass =
    size === "sm"
      ? "font-display text-base font-bold tracking-tight text-on-surface"
      : "font-display text-lg font-bold tracking-tight text-on-surface";

  return (
    <span className="inline-flex items-center gap-2">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <g transform="translate(32 32) skewX(-13) translate(-32 -32)">
          <rect x="12" y="14" width="40" height="8.5" rx="4.25" fill="#7DD3FC" />
          <rect x="26" y="14" width="8.5" height="36" rx="4.25" fill="#38BDF8" />
          <rect x="26" y="30" width="22" height="8" rx="4" fill="#38BDF8" />
        </g>
      </svg>
      <span className={textClass}>
        Takar<span className="text-primary">Fit</span>
      </span>
    </span>
  );
}
