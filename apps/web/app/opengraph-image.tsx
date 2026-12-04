import { ImageResponse } from "next/og";

export const alt = "Reachwave — Instagram Comment-to-DM Automation";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #dceeff 0%, #eef6ff 55%, #ffffff 100%)",
          color: "#000000",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        {/* Top Row: Brand Pill + API Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "14px",
                background: "#175fd9",
                border: "2px solid #000000",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                fontSize: "22px",
                fontWeight: 800,
              }}
            >
              R
            </div>
            <div
              style={{
                padding: "8px 18px",
                borderRadius: "999px",
                border: "2px solid #000000",
                background: "#ffffff",
                fontSize: "18px",
                fontWeight: 800,
                letterSpacing: "0.06em",
              }}
            >
              REACHWAVE
            </div>
          </div>

          <div
            style={{
              padding: "10px 20px",
              borderRadius: "999px",
              border: "2px solid #000000",
              background: "#55db9c",
              fontSize: "17px",
              fontWeight: 800,
              textTransform: "uppercase",
            }}
          >
            Official Meta API
          </div>
        </div>

        {/* Center Main Card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            padding: "42px 46px",
            borderRadius: "34px",
            border: "3px solid #000000",
            background: "#ffffff",
            boxShadow: "10px 12px 0 #000000",
          }}
        >
          <div
            style={{
              fontSize: "58px",
              fontWeight: 900,
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
            }}
          >
            Turn Instagram comments into instant DMs.
          </div>

          <div
            style={{
              fontSize: "24px",
              fontWeight: 600,
              lineHeight: 1.35,
              color: "#222222",
            }}
          >
            Set your keywords, target specific Reels or posts, and send automatic private replies
            with CTA buttons.
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              marginTop: "6px",
            }}
          >
            <div
              style={{
                padding: "10px 20px",
                borderRadius: "999px",
                border: "2px solid #000000",
                background: "#ffd731",
                fontSize: "18px",
                fontWeight: 800,
              }}
            >
              Comment &ldquo;LINK&rdquo;
            </div>
            <div style={{ fontSize: "24px", fontWeight: 800 }}>→</div>
            <div
              style={{
                padding: "10px 20px",
                borderRadius: "999px",
                border: "2px solid #000000",
                background: "#dceeff",
                fontSize: "18px",
                fontWeight: 800,
              }}
            >
              Instant DM + CTA Button
            </div>
          </div>
        </div>

        {/* Bottom Trust Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "19px",
            fontWeight: 700,
            color: "#111111",
          }}
        >
          <span>No credit card · Free to start</span>
          <span>AES-256 encrypted Meta tokens · Atomic No-Double-DM lock</span>
        </div>
      </div>
    ),
    size
  );
}
