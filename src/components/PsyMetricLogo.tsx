interface PsyMetricLogoProps {
  variant?: 'light' | 'dark';
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

/**
 * Custom Swiss Editorial + Laboratory Precision SVG brand mark for PsyMetric.
 * Combines the Psychology Psi (Ψ) neural synapse motif with statistical
 * normal distribution histogram bars and Gaussian curve.
 */
export function PsyMetricLogo({
  variant = 'light',
  size = 32,
  showWordmark = true,
  className = '',
}: PsyMetricLogoProps) {
  const isDark = variant === 'dark';
  const primaryStroke = isDark ? '#F8F9FA' : '#0F172A';
  const accentColor = isDark ? '#14B8A6' : '#0F766E';
  const frameBorder = isDark ? '#1E293B' : '#CBD5E1';
  const frameBg = isDark ? '#0F1115' : '#FFFFFF';
  const barMuted = isDark ? '#334155' : '#CBD5E1';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Crisp laboratory frame */}
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="4"
          fill={frameBg}
          stroke={frameBorder}
          strokeWidth="1.5"
        />

        {/* Statistical normal distribution bars (subtle backdrop) */}
        <rect x="8" y="27" width="3.5" height="5" fill={barMuted} />
        <rect x="13" y="23" width="3.5" height="9" fill={barMuted} />
        <rect x="18.25" y="19" width="3.5" height="13" fill={accentColor} fillOpacity="0.32" />
        <rect x="23.5" y="23" width="3.5" height="9" fill={barMuted} />
        <rect x="28.5" y="27" width="3.5" height="5" fill={barMuted} />

        {/* Baseline axis */}
        <line x1="6.5" y1="32" x2="33.5" y2="32" stroke={primaryStroke} strokeWidth="1.25" />

        {/* Gaussian / Neural wave curve */}
        <path
          d="M7 31C11.5 31 14 21 20 21C26 21 28.5 31 33 31"
          stroke={accentColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Psychology Psi (Ψ) neural stem & bilateral synaptic arms */}
        <line
          x1="20"
          y1="8.5"
          x2="20"
          y2="32"
          stroke={primaryStroke}
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        <path
          d="M10.5 11.5C10.5 17.5 14.5 21 20 21C25.5 21 29.5 17.5 29.5 11.5"
          stroke={primaryStroke}
          strokeWidth="1.85"
          strokeLinecap="round"
        />

        {/* Neural synapse terminal nodes */}
        <circle cx="10.5" cy="11.5" r="2.1" fill={accentColor} />
        <circle cx="29.5" cy="11.5" r="2.1" fill={accentColor} />
        <circle cx="20" cy="8.5" r="2.1" fill={primaryStroke} />
      </svg>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-serif-display text-[1.45rem] tracking-[-0.01em] ${
              isDark ? 'text-white' : 'text-[#0F172A]'
            }`}
          >
            Psy<span style={{ color: accentColor }}>Metric</span>
          </span>
        </span>
      )}
    </span>
  );
}
