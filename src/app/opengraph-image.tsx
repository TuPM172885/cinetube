import { ImageResponse } from "next/og";
import BrandMark, { BRAND_GOLD, BRAND_INK } from "@/components/layout/BrandMark";

// Default share image for pages without their own (movie pages use the movie backdrop).
export const alt = "CineTube — Xem phim hợp pháp từ YouTube";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          color: "#ececf1",
          backgroundColor: BRAND_INK,
          backgroundImage: `radial-gradient(900px 420px at 80% -10%, rgba(245,179,1,0.28), transparent 70%)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <BrandMark size={120} />
          <div style={{ display: "flex", fontSize: 112, fontWeight: 800, letterSpacing: -3 }}>
            Cine<span style={{ color: BRAND_GOLD }}>Tube</span>
          </div>
        </div>
        <div style={{ marginTop: 36, fontSize: 44, color: "#a1a1b3" }}>Xem phim hợp pháp từ YouTube</div>
        <div style={{ marginTop: 12, fontSize: 30, color: "#6e6e82" }}>Miễn phí · Kênh chính chủ · Tiếng Việt</div>
      </div>
    ),
    size,
  );
}
