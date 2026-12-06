// Series labels ("thể loại" of AI series). Pure: the label list, keyword matching and URL parsing.
// The list is the source of truth: syncTagTable() (./tagging) upserts it into the Tag table.
// A series can carry several labels from both groups. Keywords are matched on whole words in the
// series title, its aliases and its public video titles (see seriesTagText).
import { TAG_GROUP, type TagGroup } from "@/lib/constants";

export type TagDef = { slug: string; name: string; group: TagGroup; keywords: string[] };

export const TAG_DEFS: readonly TagDef[] = [
  // --- Thế giới: where the story happens -------------------------------------------------------
  {
    slug: "tu-tien",
    name: "Tu tiên",
    group: TAG_GROUP.WORLD,
    keywords: [
      "tu tiên", "tu luyện", "tu vi", "tu đạo", "tu thành", "linh căn", "luyện khí", "cảnh giới", "tông môn",
      "đại đạo", "đạo tổ", "tiên nhân", "tiên môn", "tiên tộc", "vấn đạo", "nhập đạo", "chứng đạo", "thiên kiêu",
      "đan dược", "luyện đan", "nghịch thiên", "tiên", "pháp bảo", "pháp khí", "thu đồ", "sư tôn", "sư thúc", "đệ tử",
      "tông chủ", "phong chủ", "trưởng lão", "lão tổ", "đại đế", "đại năng", "thiên thư", "thần thụ", "thần đỉnh",
      "cổ ngọc", "thần ngọc", "tu",
    ],
  },
  {
    slug: "huyen-huyen",
    name: "Huyền huyễn",
    group: TAG_GROUP.WORLD,
    keywords: [
      "thần ma", "ma đế", "ma hoàng", "ma thần", "thiên đế", "cổ thần", "thần long", "long đế", "vạn giới", "chủng tộc",
      "dị thú", "vạn yêu", "đại yêu", "thần thể", "thánh thể", "huyết mạch",
    ],
  },
  {
    slug: "co-dai",
    name: "Cổ đại – Cung đình",
    group: TAG_GROUP.WORLD,
    keywords: [
      "hoàng đế", "hoàng tử", "thái tử", "vương gia", "triều đình", "kinh thành", "quận chúa", "công chúa", "cẩm y vệ",
      "tể tướng", "tướng quân", "võ tướng", "quan văn", "biên ải", "hầu phủ", "phủ tướng quân", "vua", "đất nước",
      "quốc gia", "làm quan",
    ],
  },
  {
    slug: "vong-du",
    name: "Võng du",
    group: TAG_GROUP.WORLD,
    keywords: [
      "game", "server", "sss", "sss+", "người chơi", "pháp sư", "cung thủ", "triệu hồi sư", "skill", "boss", "tỷ máu",
      "thanh máu", "mất máu", "cấp f", "chỉ số", "trang bị", "nghề nghiệp ẩn", "sát thương",
    ],
  },
  {
    slug: "quan-su",
    name: "Quân sự",
    group: TAG_GROUP.WORLD,
    keywords: [
      "quân đội", "dẫn quân", "chiến trường", "đặc nhiệm", "đặc công", "đặc chủng", "lính đánh thuê", "chiến công",
      "thiết kỵ", "đánh giặc", "thiên tài quân sự", "lính quèn",
    ],
  },
  {
    slug: "vo-hiep",
    name: "Võ hiệp",
    group: TAG_GROUP.WORLD,
    keywords: ["võ thuật", "võ thánh", "võ kỹ", "võ thần", "tuyệt kỹ", "cao thủ", "bí kíp", "kiếm đế", "quyết", "võ công"],
  },
  {
    slug: "mat-the",
    name: "Mạt thế",
    group: TAG_GROUP.WORLD,
    keywords: ["mạt thế", "tận thế", "sinh tồn", "zombie", "thiên tai"],
  },

  // --- Mô-típ: kind of plot --------------------------------------------------------------------
  {
    slug: "nghich-tap",
    name: "Phế vật nghịch tập",
    group: TAG_GROUP.TROPE,
    keywords: [
      "phế vật", "phế linh căn", "phế tu vi", "phế truất", "tạp dịch", "bị coi thường", "quét rác", "người hầu",
      "ăn mày", "lính quèn", "ngũ linh căn", "ngụy linh căn", "không linh căn", "tạp linh căn", "bị ruồng bỏ",
      "bị gia tộc ruồng bỏ", "tốt thí",
    ],
  },
  {
    slug: "he-thong",
    name: "Hệ thống",
    group: TAG_GROUP.TROPE,
    keywords: ["hệ thống", "điểm danh", "đăng nhập", "rút thẻ", "lật thẻ", "nạp tiền", "nạp thẻ", "rút thưởng"],
  },
  {
    slug: "an-minh",
    name: "Giấu thực lực",
    group: TAG_GROUP.TROPE,
    keywords: [
      "ẩn mình", "ẩn danh", "giấu mình", "giấu diếm", "che giấu", "không thể giấu", "âm thầm", "nào ngờ", "từ lâu",
      "từ rất lâu", "quy ẩn", "ẩn cư", "không còn giấu",
    ],
  },
  {
    slug: "luyen-dan",
    name: "Luyện đan – Bảo vật",
    group: TAG_GROUP.TROPE,
    keywords: [
      "đan", "đan dược", "phế đan", "luyện đan", "thần đan", "bảo đan", "phế dược", "luyện dược", "linh dược",
      "pháp bảo", "pháp khí", "thần lô", "thần đỉnh", "hồ lô", "bảo bình", "lục bình", "tiên bình", "bình thần",
      "bình gốm", "thần ngọc", "cổ ngọc", "ngọc vỡ", "ngọc thần", "thần châu", "bí châu", "thần kính", "thần tháp",
      "càn khôn tháp", "nhẫn thần", "thần vạc", "thợ rèn", "bùa chú", "thần thụ",
    ],
  },
  {
    slug: "su-do",
    name: "Sư đồ – Tông môn",
    group: TAG_GROUP.TROPE,
    keywords: [
      "sư phụ", "sư tôn", "sư thúc", "sư huynh", "đại sư huynh", "sư đệ", "thu đồ", "đệ tử", "tông chủ", "thiếu tông chủ",
      "phong chủ", "trưởng lão", "lão tổ", "tông môn",
    ],
  },
  {
    slug: "xuyen-khong",
    name: "Xuyên không – Trọng sinh",
    group: TAG_GROUP.TROPE,
    keywords: ["xuyên", "xuyên không", "xuyên làm", "xuyên vào", "xuyên tống", "trọng sinh", "trùng sinh", "chuyển sinh", "ngủ say"],
  },
  {
    slug: "chang-re",
    name: "Hủy hôn – Chàng rể",
    group: TAG_GROUP.TROPE,
    keywords: ["hủy hôn", "chàng rể", "con rể", "ép cưới", "ly hôn", "cầu hôn", "tân hôn", "hôn thê", "nữ đế"],
  },
  {
    slug: "trieu-hoi",
    name: "Triệu hồi – Linh thú",
    group: TAG_GROUP.TROPE,
    keywords: ["triệu hồi", "thuần thú", "linh thú", "thần tướng", "thần long"],
  },
  {
    slug: "xay-dung",
    name: "Xây dựng đế chế",
    group: TAG_GROUP.TROPE,
    keywords: ["xây dựng", "xây lên", "xây tông môn", "đế chế", "cường quốc", "đồn trú", "pháo đài", "xây quân đội"],
  },
  {
    slug: "nam-ngang",
    name: "Nằm ngang – Hài",
    group: TAG_GROUP.TROPE,
    keywords: ["nằm ngang", "nằm im", "càng nằm", "ăn chơi", "an nhàn", "câu cá", "chỉ muốn"],
  },
  {
    slug: "kien-thuc",
    name: "Kiến thức hiện đại",
    group: TAG_GROUP.TROPE,
    keywords: ["kiến thức", "khoa học", "công nghệ", "tiến sĩ", "hiện đại"],
  },
];

export const TAG_BY_SLUG: ReadonlyMap<string, TagDef> = new Map(TAG_DEFS.map((t) => [t.slug, t]));
export const TAG_ORDER: ReadonlyMap<string, number> = new Map(TAG_DEFS.map((t, i) => [t.slug, i]));
export const WORLD_TAGS = TAG_DEFS.filter((t) => t.group === TAG_GROUP.WORLD);
export const TROPE_TAGS = TAG_DEFS.filter((t) => t.group === TAG_GROUP.TROPE);

/** Lower-case, NFC, punctuation → spaces, single spaces. Diacritics are kept: they change meaning in Vietnamese. */
export function normalizeTagText(s: string): string {
  return ` ${s
    .normalize("NFC")
    .toLocaleLowerCase("vi")
    .replace(/[^\p{L}\p{N}+]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

/** Text the keywords are matched against: series title, aliases and video titles. */
export function seriesTagText(parts: { title: string; aliases?: string[]; videoTitles?: string[] }): string {
  return normalizeTagText([parts.title, ...(parts.aliases ?? []), ...(parts.videoTitles ?? [])].join(" | "));
}

/** Whole-word phrase match on normalized text (both sides padded with spaces). */
function hasPhrase(text: string, phrase: string): boolean {
  const p = normalizeTagText(phrase);
  return p.trim().length > 0 && text.includes(p);
}

/** Slugs of every label whose keywords occur in `text` (from seriesTagText / normalizeTagText), in list order. */
export function matchTags(text: string): string[] {
  const t = text.startsWith(" ") ? text : normalizeTagText(text);
  return TAG_DEFS.filter((d) => d.keywords.some((k) => hasPhrase(t, k))).map((d) => d.slug);
}

/** Sort slugs in list order (world labels first), dropping unknown ones and duplicates. */
export function sortTagSlugs(slugs: Iterable<string>): string[] {
  return [...new Set(slugs)].filter((s) => TAG_BY_SLUG.has(s)).sort((a, b) => TAG_ORDER.get(a)! - TAG_ORDER.get(b)!);
}

/** At most one world and one motif label, for compact cards. */
export function cardTags(slugs: string[]): TagDef[] {
  const sorted = sortTagSlugs(slugs).map((s) => TAG_BY_SLUG.get(s)!);
  const world = sorted.find((t) => t.group === TAG_GROUP.WORLD);
  const trope = sorted.find((t) => t.group === TAG_GROUP.TROPE);
  return [world, trope].filter((t): t is TagDef => Boolean(t));
}

/** `?tag=tu-tien,he-thong` (or repeated `tag=`) → known slugs in list order. */
export function parseTagParam(v: string | string[] | undefined): string[] {
  const raw = (Array.isArray(v) ? v.join(",") : (v ?? "")).toLowerCase();
  return sortTagSlugs(raw.split(",").map((s) => s.trim()).filter(Boolean)).slice(0, TAG_DEFS.length);
}

/**
 * Label filter: inside a group any selected label matches (OR), across groups all groups must match (AND).
 * "Tu tiên + Võ hiệp" → either setting; "Tu tiên + Hệ thống" → cultivation stories with a system.
 */
export function matchesTagFilter(seriesTags: readonly string[], selected: readonly string[]): boolean {
  if (selected.length === 0) return true;
  const have = new Set(seriesTags);
  const byGroup = new Map<TagGroup, string[]>();
  for (const s of selected) {
    const def = TAG_BY_SLUG.get(s);
    if (!def) continue;
    byGroup.set(def.group, [...(byGroup.get(def.group) ?? []), s]);
  }
  return [...byGroup.values()].every((slugs) => slugs.some((s) => have.has(s)));
}
