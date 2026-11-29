import { useId } from "react";
import {
  generateHorizontalWavePaths,
  WAVE_VIEWBOX_HEIGHT,
  WAVE_VIEWBOX_WIDTH,
  type HorizontalWaveVariant,
} from "../lib/sculptedSvgWave";

interface ReachwaveBandWaveProps {
  variant: HorizontalWaveVariant;
  className?: string;
}

export function ReachwaveBandWave({ variant, className = "" }: ReachwaveBandWaveProps) {
  const uid = useId().replace(/:/g, "");
  const paths = generateHorizontalWavePaths(variant);

  const bodyGradId = `rw-body-${uid}`;
  const bevelGradId = `rw-bevel-${uid}`;
  const troughGradId = `rw-trough-${uid}`;
  const innerGradId = `rw-inner-${uid}`;
  const crestGradId = `rw-crest-${uid}`;
  const specGradId = `rw-spec-${uid}`;
  const accentGradId = `rw-accent-${uid}`;
  const grainPatternId = `rw-grain-${uid}`;
  const underClipId = `rw-under-${uid}`;
  const overClipId = `rw-over-${uid}`;

  const isLtr = paths.direction === "ltr";
  const primaryMotionClass = isLtr
    ? "will-change-transform animate-wave-drift motion-reduce:animate-none"
    : "will-change-transform animate-wave-drift-alt motion-reduce:animate-none";
  const accentMotionClass = isLtr
    ? "will-change-transform animate-wave-drift-alt motion-reduce:animate-none"
    : "will-change-transform animate-wave-drift motion-reduce:animate-none";

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 z-[1] h-[200px] overflow-hidden select-none sm:h-[260px] lg:h-[340px] ${className}`}
      aria-hidden="true"
    >
      <svg
        className="block h-full w-full"
        viewBox={`0 0 ${WAVE_VIEWBOX_WIDTH} ${WAVE_VIEWBOX_HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient
            id={bodyGradId}
            x1={isLtr ? "0%" : "100%"}
            y1="0%"
            x2={isLtr ? "100%" : "0%"}
            y2="32%"
          >
            <stop offset="0%" stopColor="#175fd9" />
            <stop offset="28%" stopColor="#3c97ff" />
            <stop offset="56%" stopColor="#1250c9" />
            <stop offset="84%" stopColor="#45a2ff" />
            <stop offset="100%" stopColor="#185ee0" />
          </linearGradient>

          <linearGradient id={bevelGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#07215c" />
            <stop offset="62%" stopColor="#0d3b99" />
            <stop offset="100%" stopColor="#061b4a" />
          </linearGradient>

          <linearGradient id={troughGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#08286b" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#061d54" stopOpacity="0.48" />
          </linearGradient>

          <linearGradient id={innerGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8ce0ff" stopOpacity="0.64" />
            <stop offset="55%" stopColor="#48a3ff" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#124fc4" stopOpacity="0.04" />
          </linearGradient>

          <linearGradient
            id={crestGradId}
            x1={isLtr ? "0%" : "100%"}
            y1="0%"
            x2={isLtr ? "100%" : "0%"}
            y2="0%"
          >
            <stop offset="0%" stopColor="#aaf2ff" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#6be3ff" stopOpacity="0.54" />
            <stop offset="100%" stopColor="#ccf9ff" stopOpacity="0.78" />
          </linearGradient>

          <linearGradient
            id={specGradId}
            x1={isLtr ? "0%" : "100%"}
            y1="0%"
            x2={isLtr ? "100%" : "0%"}
            y2="0%"
          >
            <stop offset="0%" stopColor="#ecfcff" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#94edff" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.86" />
          </linearGradient>

          <linearGradient
            id={accentGradId}
            x1={isLtr ? "100%" : "0%"}
            y1="0%"
            x2={isLtr ? "0%" : "100%"}
            y2="25%"
          >
            <stop offset="0%" stopColor="#56cbff" stopOpacity="0.90" />
            <stop offset="50%" stopColor="#257bf4" stopOpacity="0.84" />
            <stop offset="100%" stopColor="#6ce0ff" stopOpacity="0.92" />
          </linearGradient>

          {/* Lightweight vector mineral grain pattern for tactile satin sculpture finish */}
          <pattern
            id={grainPatternId}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="3" cy="5" r="0.65" fill="#061d52" fillOpacity="0.14" />
            <circle cx="11" cy="3" r="0.55" fill="#e8fbff" fillOpacity="0.18" />
            <circle cx="19" cy="7" r="0.7" fill="#061d52" fillOpacity="0.11" />
            <circle cx="7" cy="14" r="0.6" fill="#e8fbff" fillOpacity="0.16" />
            <circle cx="15" cy="12" r="0.75" fill="#061d52" fillOpacity="0.13" />
            <circle cx="22" cy="18" r="0.55" fill="#e8fbff" fillOpacity="0.18" />
            <circle cx="5" cy="21" r="0.65" fill="#061d52" fillOpacity="0.12" />
            <circle cx="13" cy="20" r="0.6" fill="#e8fbff" fillOpacity="0.14" />
          </pattern>

          {/* Open-gap split clips so companion strand seamlessly weaves under then over */}
          <clipPath id={underClipId}>
            <rect
              x={-160}
              y={-40}
              width={paths.braidSplitX + 160}
              height={WAVE_VIEWBOX_HEIGHT + 80}
            />
          </clipPath>
          <clipPath id={overClipId}>
            <rect
              x={paths.braidSplitX}
              y={-40}
              width={WAVE_VIEWBOX_WIDTH - paths.braidSplitX + 160}
              height={WAVE_VIEWBOX_HEIGHT + 80}
            />
          </clipPath>
        </defs>

        {/* Pass 1: Companion strand (underneath segment before crossover gap) */}
        <g className={accentMotionClass}>
          <g clipPath={`url(#${underClipId})`}>
            <path d={paths.accentBevelPath} fill="#08286b" fillOpacity="0.45" />
            <path
              d={paths.accentBodyPath}
              fill={`url(#${accentGradId})`}
              stroke="#0a3385"
              strokeWidth="0.75"
              strokeOpacity="0.36"
            />
            <path
              d={paths.accentHairlinePath}
              stroke="#d6f9ff"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeOpacity="0.74"
            />
          </g>
        </g>

        {/* Pass 2: Primary sculpted horizontal wave with crest swell, trough shading & tactile grain */}
        <g className={primaryMotionClass}>
          <path d={paths.outerShadowPath} fill="#061d52" fillOpacity="0.08" />
          <path d={paths.innerShadowPath} fill="#061d52" fillOpacity="0.16" />
          <path
            d={paths.bevelBasePath}
            fill={`url(#${bevelGradId})`}
            fillOpacity="0.94"
          />
          <path
            d={paths.bodyPath}
            fill={`url(#${bodyGradId})`}
            stroke="#082870"
            strokeWidth="0.85"
            strokeOpacity="0.54"
          />
          <path d={paths.troughShadePath} fill={`url(#${troughGradId})`} />
          <path d={paths.innerContourPath} fill={`url(#${innerGradId})`} />
          <path d={paths.crestHighlightPath} fill={`url(#${crestGradId})`} />
          <path d={paths.bodyPath} fill={`url(#${grainPatternId})`} opacity="0.6" />
          <path
            d={paths.specularHairlinePath}
            stroke={`url(#${specGradId})`}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>

        {/* Pass 3: Companion strand overlapping cleanly in front after crossover gap */}
        <g className={accentMotionClass}>
          <g clipPath={`url(#${overClipId})`}>
            <path d={paths.accentShadowPath} fill="#051742" fillOpacity="0.20" />
            <path d={paths.accentBevelPath} fill="#08286b" fillOpacity="0.50" />
            <path
              d={paths.accentBodyPath}
              fill={`url(#${accentGradId})`}
              stroke="#082870"
              strokeWidth="0.75"
              strokeOpacity="0.42"
            />
            <path d={paths.accentBodyPath} fill={`url(#${grainPatternId})`} opacity="0.45" />
            <path
              d={paths.accentHairlinePath}
              stroke="#e4fcff"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeOpacity="0.82"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
