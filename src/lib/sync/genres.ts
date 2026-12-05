// Standard (Vietnamese) genres used by the seed and by TMDB enrichment. Pure data, no imports.

export type StandardGenre = { slug: string; name: string; tmdbIds: number[] };

export const STANDARD_GENRES: StandardGenre[] = [
  { slug: "hanh-dong", name: "Hành động", tmdbIds: [28] },
  { slug: "phieu-luu", name: "Phiêu lưu", tmdbIds: [12] },
  { slug: "hoat-hinh", name: "Hoạt hình", tmdbIds: [16] },
  { slug: "hai", name: "Hài", tmdbIds: [35] },
  { slug: "hinh-su", name: "Hình sự", tmdbIds: [80] },
  { slug: "tai-lieu", name: "Tài liệu", tmdbIds: [99] },
  { slug: "chinh-kich", name: "Chính kịch", tmdbIds: [18] },
  { slug: "gia-dinh", name: "Gia đình", tmdbIds: [10751] },
  { slug: "gia-tuong", name: "Giả tưởng", tmdbIds: [14] },
  { slug: "lich-su", name: "Lịch sử", tmdbIds: [36] },
  { slug: "kinh-di", name: "Kinh dị", tmdbIds: [27] },
  { slug: "am-nhac", name: "Âm nhạc", tmdbIds: [10402] },
  { slug: "bi-an", name: "Bí ẩn", tmdbIds: [9648] },
  { slug: "tinh-cam", name: "Tình cảm", tmdbIds: [10749] },
  { slug: "khoa-hoc-vien-tuong", name: "Khoa học viễn tưởng", tmdbIds: [878] },
  { slug: "phim-truyen-hinh", name: "Phim truyền hình", tmdbIds: [10770] },
  { slug: "giat-gan", name: "Giật gân", tmdbIds: [53] },
  { slug: "chien-tranh", name: "Chiến tranh", tmdbIds: [10752] },
  { slug: "mien-tay", name: "Miền Tây", tmdbIds: [37] },
];

const BY_TMDB_ID = new Map(STANDARD_GENRES.flatMap((g) => g.tmdbIds.map((id) => [id, g] as const)));

/** Map TMDB genre ids to our standard genres (unknown ids are dropped, duplicates removed). */
export function genresForTmdbIds(ids: number[]): StandardGenre[] {
  const out = new Map<string, StandardGenre>();
  for (const id of ids) {
    const g = BY_TMDB_ID.get(id);
    if (g) out.set(g.slug, g);
  }
  return [...out.values()];
}
