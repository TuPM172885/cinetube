import { describe, expect, it } from "vitest";
import { foldKeepLength, matchSeries, parseAliases, parseEpisodeTitle, seriesKeys } from "@/lib/series/parse";

type Row = [title: string, kind: string, s: [number | null, number | null], e: [number | null, number | null], guess: string];

// Real titles collected from the channels in aidd_docs/PLAN-ai-series.md (2026-12-05).
const PART_EPISODE_TITLES: Row[] = [
  ["PHẦN 2 - TẬP 8 | BẢN ĐẸP | Đế Thể Bất Bại - Thiếu Chủ Bị Hủy Hôn Kích Hoạt Thánh Thể Thành Đại Đế", "EPISODE", [2, 2], [8, 8], "Đế Thể Bất Bại - Thiếu Chủ Bị Hủy Hôn Kích Hoạt Thánh Thể Thành Đại Đế"],
  ["PHẦN 6 - TẬP 7 | VẠN ĐẠO TIÊN BÌNH - Đệ Tử Ngũ Linh Căn Dùng Bình Thần Âm Thầm Tu Luyện", "EPISODE", [6, 6], [7, 7], "VẠN ĐẠO TIÊN BÌNH - Đệ Tử Ngũ Linh Căn Dùng Bình Thần Âm Thầm Tu Luyện"],
  ["Phần 2 - Tập 1 | Tạo Hóa Linh Hồ - Phàm Nhân Vấn Đạo - Phế Vật Cũng Có Thể Tu Thành Đại Đạo", "EPISODE", [2, 2], [1, 1], "Tạo Hóa Linh Hồ - Phàm Nhân Vấn Đạo - Phế Vật Cũng Có Thể Tu Thành Đại Đạo"],
  ["PHẦN 5 - TẬP 2 | 8 GIỜ | VẠN ĐẠO TIÊN BÌNH - Đệ Tử Ngũ Linh Căn Dùng Bình Thần Âm Thầm Tu Luyện", "EPISODE", [5, 5], [2, 2], "VẠN ĐẠO TIÊN BÌNH - Đệ Tử Ngũ Linh Căn Dùng Bình Thần Âm Thầm Tu Luyện"],
  ["Phần 10  - Tập 19 | Tạp Dịch Ngụy Linh Căn, Nhưng Bùa Chú Của Ta Mạnh Gấp 10 Lần", "EPISODE", [10, 10], [19, 19], "Tạp Dịch Ngụy Linh Căn, Nhưng Bùa Chú Của Ta Mạnh Gấp 10 Lần"],
  ["PHẦN 7 - TẬP 3 | BẢN ĐẸP FULL HD | Hóa Thành Thần Thụ - 1 Chiếc Lá Cũng Khiến Đại Đế Khiếp Sợ", "EPISODE", [7, 7], [3, 3], "Hóa Thành Thần Thụ - 1 Chiếc Lá Cũng Khiến Đại Đế Khiếp Sợ"],
  ["Phần 11 | Sư Thúc Đã Sống Triệu Năm - Pháp Bảo Của Sư Thúc Hơi Kỳ Lạ", "SEASON", [11, 11], [null, null], "Sư Thúc Đã Sống Triệu Năm - Pháp Bảo Của Sư Thúc Hơi Kỳ Lạ"],
  ["PHẦN 2 | BẢN ĐẸP | Thiên Mệnh Thần Đỉnh - Đệ Tử Phế Vật Tinh Luyện Thần Đan - Âm Thầm Vô Địch", "SEASON", [2, 2], [null, null], "Thiên Mệnh Thần Đỉnh - Đệ Tử Phế Vật Tinh Luyện Thần Đan - Âm Thầm Vô Địch"],
  ["Phần 46 | BẢN CHUẨN FULL HD | Nhất Kiếm Trường Sinh - Lưu Ly Kiếm Tông", "SEASON", [46, 46], [null, null], "Nhất Kiếm Trường Sinh - Lưu Ly Kiếm Tông"],
  ["Phần 3 | 9 GIỜ THỎA MÃN ÍT BUFF | Tạp Dịch Ngũ Linh Căn - Thần Bí Châu Âm Thầm Tu Luyện", "SEASON", [3, 3], [null, null], "Tạp Dịch Ngũ Linh Căn - Thần Bí Châu Âm Thầm Tu Luyện"],
  ["Phần 6 | TỔNG 40 GIỜ XEM | Đặc Nhiệm Vũ Trang Xuyên Tống, Đánh Giặc Lập Đại Chiến Công", "SEASON", [6, 6], [null, null], "Đặc Nhiệm Vũ Trang Xuyên Tống, Đánh Giặc Lập Đại Chiến Công"],
  ["MÙA 2 | 12 GIỜ THỎA MÃN | Cung Thủ SSS - Tấn Công Hồi Máu - Một Mũi Tên Gây Tỷ Điểm Sát Thương", "SEASON", [2, 2], [null, null], "Cung Thủ SSS - Tấn Công Hồi Máu - Một Mũi Tên Gây Tỷ Điểm Sát Thương"],
  ["P3 | 5 Giờ | Thiếu Gia Phế Vật - Hệ Thống Thành Cường Giả Tối Thượng - Thiên Tài Văn Chương", "SEASON", [3, 3], [null, null], "Thiếu Gia Phế Vật - Hệ Thống Thành Cường Giả Tối Thượng - Thiên Tài Văn Chương"],
  ["PHẦN CUỐI - P10 | Độc Vương SSS+ Vô Hạn Sát Thương Độc Tố - Phế Vật Thành Top 1 Server", "SEASON", [10, 10], [null, null], "Độc Vương SSS+ Vô Hạn Sát Thương Độc Tố - Phế Vật Thành Top 1 Server"],
  ["P1-4| 11,5 GIỜ THỎA MÃN | Tạp Dịch Ngũ Linh Căn - Lư Thần Nhân Bản Đan Dược - Âm Thầm Thành Đại Đế", "COMPILATION", [1, 4], [null, null], "Tạp Dịch Ngũ Linh Căn - Lư Thần Nhân Bản Đan Dược - Âm Thầm Thành Đại Đế"],
  ["PHẦN 1-9 | 36 GIỜ THỎA MÃN | Độc Vương SSS+ Vô Hạn Sát Thương Độc Tố - Phế Vật Thành Top 1 Server", "COMPILATION", [1, 9], [null, null], "Độc Vương SSS+ Vô Hạn Sát Thương Độc Tố - Phế Vật Thành Top 1 Server"],
  ["P1-7 BẢN ĐẸP | 53 Giờ Thỏa Mãn | Hóa Thành Thần Thụ - 1 Chiếc Lá Của Ta Cũng Khiến Đại Đế Khiếp Sợ", "COMPILATION", [1, 7], [null, null], "Hóa Thành Thần Thụ - 1 Chiếc Lá Của Ta Cũng Khiến Đại Đế Khiếp Sợ"],
  ["Phần 1-10 | 25 GIỜ THỎA MÃN | Sư Thúc Đã Sống Triệu Năm - Pháp Bảo Của Sư Thúc Hơi Kỳ Lạ", "COMPILATION", [1, 10], [null, null], "Sư Thúc Đã Sống Triệu Năm - Pháp Bảo Của Sư Thúc Hơi Kỳ Lạ"],
  ["Phần 7-8 | Hệ Thống Vô Hạn Thọ Nguyên Đổi Lấy Bảo Vật, Phàm Nhân Tu Thành Đại Đế", "COMPILATION", [7, 8], [null, null], "Hệ Thống Vô Hạn Thọ Nguyên Đổi Lấy Bảo Vật, Phàm Nhân Tu Thành Đại Đế"],
  ["SS 1-4 | Xếp Chót Ở Băng Nguyên! Ta Dựa Tình Báo Đoạt Top 1 Quốc Vận", "COMPILATION", [1, 4], [null, null], "Xếp Chót Ở Băng Nguyên! Ta Dựa Tình Báo Đoạt Top 1 Quốc Vận"],
  ["FULL BỘ CÓ KẾT | 24 GIỜ THỎA MÃN | Xuyên Game Tu Tiên, Chỉ Mình Ta Có Thể Nạp Thẻ Vô Hạn", "COMPILATION", [null, null], [null, null], "Xuyên Game Tu Tiên, Chỉ Mình Ta Có Thể Nạp Thẻ Vô Hạn"],
  ["8 GIỜ THỎA MÃN | Phế Vật Kích Hoạt SSS+ Gấp 10 Lần Trang Bị Thần Cấp - Chỉ Số Của Ta Là Vô Địch", "STANDALONE", [null, null], [null, null], "Phế Vật Kích Hoạt SSS+ Gấp 10 Lần Trang Bị Thần Cấp - Chỉ Số Của Ta Là Vô Địch"],
  ["3,5 GIỜ | Cổ Đế Thần Ma - Thế Tử Phế Vật Nào Ngờ Là Cường Giả Bất Khả Chiến Bại Sống Ẩn Danh", "STANDALONE", [null, null], [null, null], "Cổ Đế Thần Ma - Thế Tử Phế Vật Nào Ngờ Là Cường Giả Bất Khả Chiến Bại Sống Ẩn Danh"],
  ["8.1 GIỜ | Toàn Cầu Bước Vào Cuộc Đua Sinh Tồn Khốc Liệt", "STANDALONE", [null, null], [null, null], "Toàn Cầu Bước Vào Cuộc Đua Sinh Tồn Khốc Liệt"],
  ["4H | Chàng Rể Phế Vật - Hệ Thống Gia Tộc Mạnh Nhất - Đến Người Quét Rác Cũng Thành Đại Đế", "STANDALONE", [null, null], [null, null], "Chàng Rể Phế Vật - Hệ Thống Gia Tộc Mạnh Nhất - Đến Người Quét Rác Cũng Thành Đại Đế"],
  ["Pháp Sư Cấp F - Kích Hoạt Thiên Phú SSS+ Tỷ Lệ Cường Hóa Vũ Khí Luôn Đạt 100% Trở Thành Vô Địch", "STANDALONE", [null, null], [null, null], "Pháp Sư Cấp F - Kích Hoạt Thiên Phú SSS+ Tỷ Lệ Cường Hóa Vũ Khí Luôn Đạt 100% Trở Thành Vô Địch"],
  ["Phần 37: Không Có Chút Tu Vi, Ta Tưởng Mình Là Phế Vật", "SEASON", [37, 37], [null, null], "Không Có Chút Tu Vi, Ta Tưởng Mình Là Phế Vật"],
  ["Phần 3, Thức Tỉnh Dung Hợp Vô Hạn SSS, Tôi Làm Trùm Mạt Thế", "SEASON", [3, 3], [null, null], "Thức Tỉnh Dung Hợp Vô Hạn SSS, Tôi Làm Trùm Mạt Thế"],
  ["P1, Thiếu Niên Thức Tỉnh Kiếm Tiên, Sở Hữu Năng Lực Đọc Tiếng Lòng Vạn Vật", "SEASON", [1, 1], [null, null], "Thiếu Niên Thức Tỉnh Kiếm Tiên, Sở Hữu Năng Lực Đọc Tiếng Lòng Vạn Vật"],
  ["SS3 | Cao Võ: Bị Cướp Thiên Phú SS, Ta Thức Tỉnh Hệ Thống Trang Bị X10!", "SEASON", [3, 3], [null, null], "Cao Võ: Bị Cướp Thiên Phú SS, Ta Thức Tỉnh Hệ Thống Trang Bị X10!"],
  ["【Mùa 1–3】Nữ Phụ Nổi Loạn: Tôi Dựa Vào Hồi Quy Để Tu Tiên!", "COMPILATION", [1, 3], [null, null], "Nữ Phụ Nổi Loạn: Tôi Dựa Vào Hồi Quy Để Tu Tiên!"],
  ["【Mùa 2 | Quái Đàm Vô Hạn: Nhân Cách Thứ Hai Đang Được Kích Hoạt!】", "SEASON", [2, 2], [null, null], "Quái Đàm Vô Hạn: Nhân Cách Thứ Hai Đang Được Kích Hoạt!"],
  ["Fulll Phần 1 |【Đầu Bếp Hiện Đại Xuyên Thành Cô Vợ Béo 100kg Nhà Nông!】", "SEASON", [1, 1], [null, null], "Đầu Bếp Hiện Đại Xuyên Thành Cô Vợ Béo 100kg Nhà Nông!"],
  ["01-83 | Xuyên Vào Tùy Tùng Của Phản Diện , Ta Bị Các Nữ Nhân Vật Chính Nghe Được Tiếng Lòng", "COMPILATION", [null, null], [1, 83], "Xuyên Vào Tùy Tùng Của Phản Diện , Ta Bị Các Nữ Nhân Vật Chính Nghe Được Tiếng Lòng"],
  ["Ai nói công tử ăn chơi không thể đỗ Trạng Nguyên | Phần 2", "SEASON", [2, 2], [null, null], "Ai nói công tử ăn chơi không thể đỗ Trạng Nguyên"],
  ["ĐẠI QUẢN GIA LÀ MA HOÀNG TẬP 447 | MANHUA THUYẾT MINH | REVIEW TRUYỆN TRANH", "EPISODE", [null, null], [447, 447], "ĐẠI QUẢN GIA LÀ MA HOÀNG"],
  ["[TẬP 1-133] TA LÀ PHÁN QUAN MINH PHỦ | Truyện Tranh Động Thuyết Minh", "COMPILATION", [null, null], [1, 133], "TA LÀ PHÁN QUAN MINH PHỦ"],
  ["[Full 1-314 | Bản đẹp 2K] Thảm Họa Tử Linh Sư - Lâm Mặc Ngữ | Truyện Tranh Động - Phần 2", "COMPILATION", [2, 2], [1, 314], "Thảm Họa Tử Linh Sư - Lâm Mặc Ngữ"],
  ["Reborn to Build an Apocalypse Base Part 3 Episodes 16-21 | Zombie Movie | Zoo AI Movies", "COMPILATION", [3, 3], [16, 21], "Reborn to Build an Apocalypse Base"],
];

describe("parseEpisodeTitle (PART_EPISODE channels)", () => {
  it.each(PART_EPISODE_TITLES)("%s", (title, kind, [sf, st], [ef, et], guess) => {
    const r = parseEpisodeTitle(title, "PART_EPISODE");
    expect(r).toMatchObject({ videoKind: kind, seasonFrom: sf, seasonTo: st, episodeFrom: ef, episodeTo: et });
    expect(r.seriesTitleGuess).toBe(guess);
  });

  it("flags the last part", () => {
    expect(parseEpisodeTitle("PHẦN CUỐI - P10 | Độc Vương").isFinal).toBe(true);
    expect(parseEpisodeTitle("FULL BỘ CÓ KẾT | 24 GIỜ THỎA MÃN | Xuyên Game").isFinal).toBe(true);
    expect(parseEpisodeTitle("PHẦN 2 - TẬP 8 | Đế Thể Bất Bại").isFinal).toBe(false);
  });
});

describe("parseEpisodeTitle (SEASON_PART channels, e.g. Giấc Mộng Tu Tiên)", () => {
  it.each<Row>([
    ["(Mùa 5 - Phần 7) Thiên Đạo Sụp Đổ - Từ Phàm Nhân Ta Nghịch Thiên Tu Đạo", "EPISODE", [5, 5], [7, 7], "Thiên Đạo Sụp Đổ - Từ Phàm Nhân Ta Nghịch Thiên Tu Đạo"],
    ["(Mùa 5 - Phần 4 - 5) Thiên Đạo Sụp Đổ - Từ Phàm Nhân Ta Nghịch Thiên Tu Đạo", "COMPILATION", [5, 5], [4, 5], "Thiên Đạo Sụp Đổ - Từ Phàm Nhân Ta Nghịch Thiên Tu Đạo"],
    ["(Mùa 2) Ngũ Linh Căn Bị Coi Là Phế Vật, Ta Nhặt Được Thần Kính Tăng Tốc Thời Gian", "SEASON", [2, 2], [null, null], "Ngũ Linh Căn Bị Coi Là Phế Vật, Ta Nhặt Được Thần Kính Tăng Tốc Thời Gian"],
    ["Mùa 2 - Tập 6 Vùng Dịch 704 | Phim Ngắn AIGC", "EPISODE", [2, 2], [6, 6], "Vùng Dịch 704"],
    ["Mùa 2 - Tập 3-5 Vùng Dịch 704 | Phim Ngắn AIGC", "COMPILATION", [2, 2], [3, 5], "Vùng Dịch 704"],
    ["Full Mùa 2 Vùng Dịch 704 | Phim Ngắn AIGC", "SEASON", [2, 2], [null, null], "Vùng Dịch 704"],
    ["Chuyện Cũ Vùng Biên Tập 6 | Phim Ngắn AIGC", "EPISODE", [null, null], [6, 6], "Chuyện Cũ Vùng Biên"],
  ])("%s", (title, kind, [sf, st], [ef, et], guess) => {
    const r = parseEpisodeTitle(title, "SEASON_PART", "Phim Ngắn AIGC");
    expect(r).toMatchObject({ videoKind: kind, seasonFrom: sf, seasonTo: st, episodeFrom: ef, episodeTo: et });
    expect(r.seriesTitleGuess).toBe(guess);
  });

  it("reads a bare 'Phần N' as an episode", () => {
    expect(parseEpisodeTitle("Phần 7 | Thiên Đạo Sụp Đổ", "SEASON_PART")).toMatchObject({
      videoKind: "EPISODE",
      seasonFrom: null,
      episodeFrom: 7,
    });
  });
});

describe("foldKeepLength", () => {
  it("keeps the string length and strips diacritics", () => {
    const s = "PHẦN 2 - TẬP 8 | Đế Thể";
    expect(foldKeepLength(s)).toHaveLength(s.length);
    expect(foldKeepLength(s)).toBe("phan 2 - tap 8 | de the");
  });
});

describe("matchSeries", () => {
  const candidates = [
    { id: "tdsd", title: "Thiên Đạo Sụp Đổ", aliases: [] },
    { id: "vdtb", title: "Vạn Đạo Tiên Bình", aliases: ["Vạn Đạo Tiên Bình - Đệ Tử Ngũ Linh Căn Dùng Bình Thần"] },
    { id: "cr1", title: "Chàng Rể Bị Hủy Hôn - Nào Ngờ Là Con Trai Thiên Đế Ẩn Danh", aliases: [] },
    { id: "cr2", title: "Chàng Rể Bị Hủy Hôn - Ta Triệu Hồi 9 Thần Long", aliases: [] },
  ];

  it("matches on the main name before ' - ' (case and accents ignored)", () => {
    expect(matchSeries("THIÊN ĐẠO SỤP ĐỔ - Từ Phàm Nhân Ta Nghịch Thiên Tu Đạo", candidates)).toBe("tdsd");
    expect(matchSeries("VẠN ĐẠO TIÊN BÌNH - Đệ Tử Ngũ Linh Căn Dùng Bình Thần Âm Thầm Tu Luyện", candidates)).toBe("vdtb");
  });

  it("prefers a full-title match and refuses ambiguous main names", () => {
    expect(matchSeries("Chàng Rể Bị Hủy Hôn - Ta Triệu Hồi 9 Thần Long", candidates)).toBe("cr2");
    expect(matchSeries("Chàng Rể Bị Hủy Hôn - Hệ Thống Thiên Mệnh Vạn Giới", candidates)).toBeNull();
  });

  it("returns null for unknown or empty titles", () => {
    expect(matchSeries("Đế Thể Bất Bại - Thiếu Chủ", candidates)).toBeNull();
    expect(matchSeries("", candidates)).toBeNull();
  });

  it("builds keys and parses aliases safely", () => {
    expect(seriesKeys("Thiên Đạo Sụp Đổ - Từ Phàm Nhân")).toEqual({ full: "thien-dao-sup-do-tu-pham-nhan", head: "thien-dao-sup-do" });
    expect(parseAliases('["a", "", 3, "b"]')).toEqual(["a", "b"]);
    expect(parseAliases("not json")).toEqual([]);
    expect(parseAliases(null)).toEqual([]);
  });
});
