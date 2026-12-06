import { ImageResponse } from "next/og";
import BrandMark, { BRAND_GOLD } from "@/components/layout/BrandMark";

/**
 * PNG app icons for the web manifest (Android needs 192/512 PNGs, plus a maskable one, to offer
 * "Install app"). Same drawing as src/app/icon.svg. The maskable icon keeps the mark inside the
 * central safe zone on a full-bleed gold background, so any launcher mask shape looks right.
 */
const ICONS: Record<string, { size: number; maskable: boolean }> = {
  "192.png": { size: 192, maskable: false },
  "512.png": { size: 512, maskable: false },
  "maskable-512.png": { size: 512, maskable: true },
};

export async function GET(_req: Request, ctx: RouteContext<"/pwa-icon/[name]">) {
  const { name } = await ctx.params;
  const icon = ICONS[name];
  if (!icon) return new Response("Not found", { status: 404 });
  const { size, maskable } = icon;
  return new ImageResponse(
    maskable ? (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: BRAND_GOLD }}>
        <BrandMark size={Math.round(size * 0.72)} />
      </div>
    ) : (
      <BrandMark size={size} />
    ),
    {
      width: size,
      height: size,
      headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
    },
  );
}
