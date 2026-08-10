import { cn } from "@/lib/cn";

/**
 * Wordmark "SAMMY" reconstruido como componente real (no screenshot),
 * fiel a la paleta oficial de Notas/1. — ver docs/DESIGN_SYSTEM.md y
 * ADR-005. Úsalo donde se necesite texto de marca vivo (encabezados,
 * splash); para el ícono/lockup ilustrado usa
 * `public/brand/sammy-logo-lockup.png` vía `next/image`.
 */
const LETTER_COLORS = [
  "text-teal",
  "text-amber",
  "text-purple",
  "text-blue",
  "text-green",
] as const;

const SIZE_CLASSES = {
  sm: "text-xl",
  md: "text-3xl",
  lg: "text-5xl",
} as const;

export function Wordmark({
  size = "md",
  className,
  withTagline = false,
}: {
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
  withTagline?: boolean;
}) {
  const letters = "SAMMY".split("");

  return (
    <span className={cn("inline-flex flex-col items-center gap-1", className)}>
      <span
        className={cn("inline-flex font-extrabold tracking-tight", SIZE_CLASSES[size])}
        aria-label="SAMMY"
      >
        {letters.map((letter, i) => (
          <span
            key={`${letter}-${i}`}
            aria-hidden="true"
            className={LETTER_COLORS[i % LETTER_COLORS.length]}
          >
            {letter}
          </span>
        ))}
      </span>
      {withTagline ? (
        <span className="text-text-secondary text-sm font-semibold">
          Cada momento cuenta.
        </span>
      ) : null}
    </span>
  );
}
