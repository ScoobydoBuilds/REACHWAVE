import React from "react";

export interface ReachwaveLogoMarkProps {
  size?: number;
  /** Surface theme for stroke contrast ("light" = #000, "dark" = #fff, "auto" = currentColor with dark: invert) */
  theme?: "light" | "dark" | "auto";
  /** Render purely in monochrome ink/white without the #4da2ff blue dot */
  monochrome?: boolean;
  className?: string;
}

export function ReachwaveLogoMark({
  size = 36,
  theme = "light",
  monochrome = false,
  className,
}: ReachwaveLogoMarkProps) {
  const strokeColor =
    theme === "dark" ? "#ffffff" : theme === "auto" ? "currentColor" : "#000000";
  const dotColor = monochrome ? strokeColor : "#4da2ff";
  const svgClassName =
    [theme === "auto" ? "text-black dark:text-white" : null, className]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={svgClassName}
    >
      <path
        d="M36.8 16.4 A17.2 17.2 0 1 1 28.1 4.8"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M8.8 22.8 C12.2 14.4 16.4 14.4 19.6 20.0 C22.8 25.6 26.2 25.0 29.9 17.5"
        stroke={strokeColor}
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="33.7" cy="9.7" r="2.75" fill={dotColor} />
    </svg>
  );
}

/** Crisp stroke Instagram camera icon matching Lucide UI sizing */
export function InstagramMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

/* ---------------- Die-Cut Sticker Illustrations ---------------- */

/** Angled ticket die-cut ember rocket badge with solid black graphic offset */
export function StickerRocket({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      <svg
        width="92"
        height="92"
        viewBox="0 0 92 92"
        fill="none"
        className="will-change-transform animate-sticker-float-a motion-reduce:animate-none"
      >
        {/* Solid ink offset backing */}
        <path
          d="M25 14L74 11C79.5 10.7 84 15 84 20.5V69.5C84 75 79.5 79.5 74 79.5H25C19.5 79.5 15 75 15 69.5V54.5C18.8 54.5 21.5 51.4 21.5 47.5C21.5 43.6 18.8 40.5 15 40.5V24C15 18.5 19.5 14.3 25 14Z"
          transform="translate(4, 5)"
          fill="#000000"
        />
        {/* Crisp white die-cut sticker rim */}
        <path
          d="M25 14L74 11C79.5 10.7 84 15 84 20.5V69.5C84 75 79.5 79.5 74 79.5H25C19.5 79.5 15 75 15 69.5V54.5C18.8 54.5 21.5 51.4 21.5 47.5C21.5 43.6 18.8 40.5 15 40.5V24C15 18.5 19.5 14.3 25 14Z"
          fill="#ffffff"
          stroke="#000000"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Inner ember core */}
        <path
          d="M27 19L71 16.5C75.2 16.2 78.5 19.5 78.5 23.8V66.5C78.5 70.7 75.2 74 71 74H27C22.8 74 19.5 70.7 19.5 66.5V58C24 56.8 27 52.6 27 47.5C27 42.4 24 38.2 19.5 37V26.5C19.5 22.3 22.8 19.2 27 19Z"
          fill="#fb4903"
          stroke="#000000"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Paper-plane rocket */}
        <path
          d="M64 27L29 41.5L42.5 47.5L48.5 61L64 27Z"
          fill="#ffffff"
          stroke="#000000"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M42.5 47.5L64 27" stroke="#000000" strokeWidth="2" strokeLinecap="round" />
        <circle cx="32" cy="59" r="4" fill="#ffd731" stroke="#000000" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

/** True die-cut speech bubble sticker silhouette */
export function StickerCommentBubble({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      <svg
        width="98"
        height="82"
        viewBox="0 0 98 82"
        fill="none"
        className="will-change-transform animate-sticker-float-b motion-reduce:animate-none"
      >
        {/* Ink offset backing */}
        <path
          d="M20 10H74C82.8 10 90 17.2 90 26V48C90 56.8 82.8 64 74 64H42L24 75V64H20C11.2 64 4 56.8 4 48V26C4 17.2 11.2 10 20 10Z"
          transform="translate(4, 4)"
          fill="#000000"
        />
        {/* White sticker die-cut edge */}
        <path
          d="M20 10H74C82.8 10 90 17.2 90 26V48C90 56.8 82.8 64 74 64H42L24 75V64H20C11.2 64 4 56.8 4 48V26C4 17.2 11.2 10 20 10Z"
          fill="#ffffff"
          stroke="#000000"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Sunburst inner bubble */}
        <path
          d="M21 15H73C79.1 15 84 19.9 84 26V47C84 53.1 79.1 58 73 58H40L28 65.5V58H21C14.9 58 10 53.1 10 47V26C10 19.9 14.9 15 21 15Z"
          fill="#ffd731"
          stroke="#000000"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="34" cy="36.5" r="3.6" fill="#000000" />
        <circle cx="47" cy="36.5" r="3.6" fill="#000000" />
        <circle cx="60" cy="36.5" r="3.6" fill="#000000" />
      </svg>
    </div>
  );
}

/** Scalloped seal-stamp die-cut verification sticker */
export function StickerCheck({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      <svg
        width="88"
        height="88"
        viewBox="0 0 88 88"
        fill="none"
        className="will-change-transform animate-sticker-float-c motion-reduce:animate-none"
      >
        {/* Ink offset backing */}
        <path
          d="M42 6L51.5 12.2L62.8 10.8L67.6 21.2L78 26L76.6 37.3L82.8 46.8L76.6 56.3L78 67.6L67.6 72.4L62.8 82.8L51.5 81.4L42 87.6L32.5 81.4L21.2 82.8L16.4 72.4L6 67.6L7.4 56.3L1.2 46.8L7.4 37.3L6 26L16.4 21.2L21.2 10.8L32.5 12.2L42 6Z"
          transform="translate(3, 3.5) scale(0.95)"
          fill="#000000"
        />
        {/* Crisp white die-cut seal rim */}
        <path
          d="M42 6L51.5 12.2L62.8 10.8L67.6 21.2L78 26L76.6 37.3L82.8 46.8L76.6 56.3L78 67.6L67.6 72.4L62.8 82.8L51.5 81.4L42 87.6L32.5 81.4L21.2 82.8L16.4 72.4L6 67.6L7.4 56.3L1.2 46.8L7.4 37.3L6 26L16.4 21.2L21.2 10.8L32.5 12.2L42 6Z"
          transform="translate(1, -2) scale(0.95)"
          fill="#ffffff"
          stroke="#000000"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Mint pop core circle */}
        <circle cx="41" cy="42.5" r="26" fill="#55db9c" stroke="#000000" strokeWidth="1.75" />
        <circle cx="41" cy="42.5" r="18" fill="#ffffff" stroke="#000000" strokeWidth="1.75" />
        <path
          d="M32 43L38 49L51 36"
          stroke="#000000"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/** Die-cut notification badge with protruding mint delivery dot */
export function StickerDmCard({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      <svg
        width="102"
        height="90"
        viewBox="0 0 102 90"
        fill="none"
        className="will-change-transform animate-sticker-float-a [animation-delay:-2.1s] motion-reduce:animate-none"
      >
        {/* Ink offset backing */}
        <rect x="7" y="13" width="88" height="72" rx="18" fill="#000000" />
        {/* White sticker body */}
        <rect
          x="3"
          y="9"
          width="88"
          height="72"
          rx="18"
          fill="#ffffff"
          stroke="#000000"
          strokeWidth="1.75"
        />
        {/* Voltage violet card face */}
        <rect
          x="8"
          y="14"
          width="78"
          height="62"
          rx="14"
          fill="#5c4ade"
          stroke="#000000"
          strokeWidth="1.5"
        />
        <rect
          x="16"
          y="22"
          width="62"
          height="26"
          rx="9"
          fill="#ffffff"
          stroke="#000000"
          strokeWidth="1.6"
        />
        <path d="M25 35H52" stroke="#000000" strokeWidth="3" strokeLinecap="round" />
        <circle cx="64" cy="35" r="4.5" fill="#4da2ff" stroke="#000000" strokeWidth="1.4" />
        <text
          x="47"
          y="65"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="11.5"
          fontWeight="700"
          letterSpacing="1.1"
          fontFamily="sans-serif"
        >
          DM SENT
        </text>
        {/* Protruding status pip */}
        <circle cx="88" cy="12" r="9" fill="#55db9c" stroke="#000000" strokeWidth="1.75" />
        <path
          d="M84.5 12.2L87 14.5L91.8 9.8"
          stroke="#000000"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/** Die-cut keyword luggage tag sticker with punched hole & offset shadow */
export function StickerKeywordTag({
  className,
  label = "#LINK",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div className={className} aria-hidden="true">
      <svg
        width="114"
        height="62"
        viewBox="0 0 114 62"
        fill="none"
        className="will-change-transform animate-sticker-float-b [animation-delay:-0.8s] motion-reduce:animate-none"
      >
        {/* Ink offset backing */}
        <path
          d="M24 8H90C99.9 8 108 16.1 108 26V32C108 41.9 99.9 50 90 50H24L7 32.8C4.8 30.6 4.8 27.4 7 25.2L24 8Z"
          transform="translate(3, 4)"
          fill="#000000"
        />
        {/* Crisp white sticker rim */}
        <path
          d="M24 8H90C99.9 8 108 16.1 108 26V32C108 41.9 99.9 50 90 50H24L7 32.8C4.8 30.6 4.8 27.4 7 25.2L24 8Z"
          fill="#ffffff"
          stroke="#000000"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Lavender inner tag */}
        <path
          d="M26 13H89C96.2 13 102 18.8 102 26V32C102 39.2 96.2 45 89 45H26L12 31.2C10.8 30 10.8 28 12 26.8L26 13Z"
          fill="#e9ccff"
          stroke="#000000"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Punched grommet hole */}
        <circle cx="24" cy="29" r="4.5" fill="#ffffff" stroke="#000000" strokeWidth="1.5" />
        <text
          x="63"
          y="33.5"
          textAnchor="middle"
          fill="#000000"
          fontSize={label.length > 5 ? 12.5 : 14.5}
          fontWeight="800"
          letterSpacing="0.4"
          fontFamily="sans-serif"
        >
          {label}
        </text>
      </svg>
    </div>
  );
}

/** Animated die-cut error sticker for 400 / 401 / 404 / 500 / offline API alerts */
export function StickerApiAlert({
  code = "ERR",
  kind = "server",
  className,
}: {
  code?: string;
  kind?: "unreachable" | "unauthorized" | "bad_request" | "not_found" | "server" | "unknown";
  className?: string;
}) {
  const isCritical = kind === "server" || kind === "unreachable";
  const isNotFound = kind === "not_found";
  const fillColor = isCritical ? "#fb4903" : isNotFound ? "#e9ccff" : "#ffd731";
  const accentColor = isCritical ? "#ffd731" : isNotFound ? "#4da2ff" : "#fb4903";
  const textColor = isCritical ? "#ffffff" : "#000000";
  const displayCode = code.slice(0, 4).toUpperCase();

  return (
    <div className={className} aria-hidden="true">
      <svg
        width="84"
        height="76"
        viewBox="0 0 92 84"
        fill="none"
        className="will-change-transform animate-sticker-float-a motion-reduce:animate-none"
      >
        {/* Ink offset backing */}
        <path
          d="M18 14L70 10C77.5 9.4 83.5 15.2 83.5 22.8V56C83.5 63.5 77.5 69.5 70 69.5H19C11.5 69.5 5.5 63.5 5.5 56V26.5C5.5 19.8 11 14.5 18 14Z"
          transform="translate(3.5, 4.5)"
          fill="#000000"
        />
        {/* Crisp white die-cut edge */}
        <path
          d="M18 14L70 10C77.5 9.4 83.5 15.2 83.5 22.8V56C83.5 63.5 77.5 69.5 70 69.5H19C11.5 69.5 5.5 63.5 5.5 56V26.5C5.5 19.8 11 14.5 18 14Z"
          fill="#ffffff"
          stroke="#000000"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Inner colored card */}
        <path
          d="M20 19L68.5 15.5C73.8 15.1 78.2 19.3 78.2 24.6V54.5C78.2 59.8 73.9 64 68.6 64H20.5C15.2 64 11 59.8 11 54.5V28.2C11 23.3 14.9 19.4 20 19Z"
          fill={fillColor}
          stroke="#000000"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Top alert badge dot / mini bolt */}
        <circle cx="24" cy="29" r="5" fill={accentColor} stroke="#000000" strokeWidth="1.5" />
        <path
          d="M66 23L62.5 29H67L63.5 35"
          stroke={textColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Bold status code */}
        <text
          x="45"
          y="51"
          textAnchor="middle"
          fill={textColor}
          fontSize={displayCode.length >= 4 ? 17 : 21}
          fontWeight="900"
          letterSpacing="0.5"
          fontFamily="sans-serif"
        >
          {displayCode}
        </text>
      </svg>
    </div>
  );
}
