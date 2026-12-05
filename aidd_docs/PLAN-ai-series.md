# CineTube — Phase 3: Tổng hợp phim AI nhiều tập

> Tiếp nối [PLAN.md](PLAN.md) và [PLAN-phase2-ui.md](PLAN-phase2-ui.md). Giữ mọi quy ước chung và hợp đồng module của PLAN.md
> trừ những chỗ ghi rõ là thay đổi ở đây.

## 1. Mục tiêu

Biến CineTube thành nơi **gom các tập của phim AI** (hoạt hình 3D AI tu tiên / hệ thống / mạt thế, lồng tiếng Việt)
từ **nhiều kênh YouTube**, xếp đúng thứ tự Mùa → Tập, để người xem theo dõi liền mạch mà không phải tự tìm:
- tập nằm rải rác giữa hàng trăm video của một kênh, hoặc kênh A thiếu tập mà kênh B có;
- xem hết tập tự sang tập sau; biết ngay khi có tập mới.

Phim lẻ hiện có vẫn giữ; phim AI là một mục mới (`/series`).

## 2. Quyết định về nguồn (người dùng chốt 2026-12-05: hướng **(a)**)

Khảo sát cho thấy phần lớn kênh phim AI tiếng Việt là kênh **lồng tiếng lại** phim AI Trung Quốc, không phải tác giả gốc
(cùng một bộ xuất hiện ở nhiều kênh, khung hình còn phụ đề Trung in cứng). Người dùng chấp nhận lấy từ các kênh này.
Quy tắc "chỉ kênh chính chủ" trong `CLAUDE.md` được nới cho nguồn loại `AI_SERIES`, kèm các biện pháp bắt buộc:

- **Chỉ nhúng** bằng YouTube IFrame Player — vẫn không tải/re-host, không che/sửa player, không dùng `search.list`.
- Luôn hiện **tên kênh đăng tải + link về video gốc + nút "Đăng ký kênh"** cạnh player.
- **Trang `/ban-quyen` + quy trình gỡ**: form/email nhận khiếu nại; admin có nút "Gỡ theo khiếu nại" (ẩn vĩnh viễn,
  `hiddenByAdmin = true`, ghi lý do) cho một video, cả một bộ, hoặc cả một nguồn.
- **Nhãn nội dung**: "Nội dung tạo bằng AI" và cảnh báo độ tuổi khi nguồn ghi 18+.
- **Bản dự phòng**: một tập có thể có nhiều video từ nhiều kênh → video chính bị gỡ thì tự chuyển sang bản khác.

## 3. Khảo sát nguồn (2026-12-05)

| Kênh | Sub | Kiểu đánh số / độ dài |
|---|---|---|
| Thảo Lác `UCT6QDt-BndIHyzL_E5eza2Q` | 274K | `PHẦN 2 - TẬP 8 \| …`, `Phần 11 \| …`, gộp `P1-4 \| 11,5 GIỜ`; 25 phút–53 giờ; ~10 video/ngày |
| 2K Sub `UCOt427I8MNYQubeVLWqdn_g` | 324K | `9 GIỜ THỎA MÃN \| …`, `SS3 \| …` |
| Tiểu Hồ Review `UCoygEVORiacAS8QvzBzzMFA` | 266K | `Phần 47 \| …`, `Phần 1-2 \| …` |
| Tiểu Hồ Tu Tiên `UC7MXf45IPJj4wjDOTEsl6cA` | 88K | `MÙA 4 \| …`, `PHẦN 7 \| …` |
| Não Phẳng Tu Tiên `UCZFxno6YgiW4rIJb534B6TQ` | 74K | `Phần 37: …` |
| Mộng Ảnh Studio `UCcD7v0pn8RcMdOan9fo4Djw` | 58K | `【Mùa 1–3】…` |
| Sư Phò Hoạt Hình `UCpUsuUSt_dHHbRZztVSwmUA` | 57K | `01-83 \| …` |
| Anime 3D Trung Quốc `UCX6GJ_ErLHnogg5Xhrvh8_Q` | 48K | `Phần 3, …`, `P1, …` |
| Giấc Mộng Tu Tiên `UCOQHUfdEJ4cgF_vDNzXMwWg` | 47K | `(Mùa 5 - Phần 7) …` (≈ "Phần 5 - Tập 7" bên Thảo Lác) |
| Phim Zoo AI `UCaJF3EewrPYPb1rHpSUKtDA` | 22K | `Part 3 Episodes 16-21` (có cả bản tiếng Anh) |
| Phim Ngắn AIGC `UCaZkewf7wTDA7iFh89nLLlQ` | 11K | `Mùa 2 - Tập 6 …`, tập ~5 phút |
| Tiêu Chấn `UCm6unL67YQgVFvByGy-jj_A` | 9.6K | `8.1 GIỜ \| …` |
| Kim Anh Review `UCjubDuEaSAdWlDjTSQNRFPw` | 5.4K | `SS 1-4 \| …` |

Đặc điểm chung rút ra:
1. **Bốn loại video**: tập lẻ, cả một mùa/phần, bản gộp nhiều phần (`P1-4`, `SS 1-4`, `Mùa 1–3`, `01-83`, `FULL BỘ`),
   và "X GIỜ" (truyện trọn bộ — hoặc phần 1 của bộ sẽ có phần 2). Bản gộp trùng nội dung với tập lẻ.
2. **Tên bộ không ổn định**: phụ đề thay đổi giữa các video; nhiều bộ khác nhau dùng chung tiền tố
   ("Chàng Rể Bị Hủy Hôn - …", "Tạp Dịch Ngũ Linh Căn - …"); mỗi kênh dịch tên khác nhau.
3. **Mỗi kênh đánh số một kiểu** (Phần/Tập vs Mùa/Phần). Playlist theo bộ có nhưng thiếu (đa số 2 video).
4. Có tập chỉ ~5–35 phút → `MIN_MOVIE_DURATION_MIN = 40` sẽ loại mất.

## 4. Thiết kế

### 4.1 Dữ liệu (Master — `prisma/schema.prisma`, `constants.ts`)

```prisma
model Series {
  id          String   @id @default(cuid())
  slug        String   @unique
  title       String            // tên chuẩn do admin đặt
  aliases     String   @default("[]") // JSON: các tên khác nhau giữa kênh, dùng để ghép
  description String   @default("")
  posterUrl   String?
  status      String   @default("ONGOING")  // SERIES_STATUS: ONGOING | COMPLETED
  isAI        Boolean  @default(true)
  ageWarning  Boolean  @default(false)
  hiddenByAdmin Boolean @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  videos      Movie[]
  follows     SeriesFollow[]
}

// Movie: thêm
  seriesId     String?
  series       Series?  @relation(fields: [seriesId], references: [id], onDelete: SetNull)
  videoKind    String   @default("MOVIE")  // VIDEO_KIND: MOVIE | EPISODE | SEASON | COMPILATION | STANDALONE
  seasonFrom   Int?     // EPISODE/SEASON: mùa; COMPILATION: mùa đầu
  seasonTo     Int?     // COMPILATION: mùa cuối
  episodeFrom  Int?     // EPISODE: số tập; COMPILATION theo tập: tập đầu
  episodeTo    Int?
  /// Gán bộ/tập: AUTO (regex/AI đề xuất, chưa duyệt) | CONFIRMED (admin duyệt) | REJECTED
  seriesMatch  String?
  @@index([seriesId, seasonFrom, episodeFrom])

// Source: thêm
  kind            String @default("MOVIE")  // SOURCE_KIND: MOVIE | AI_SERIES
  minDurationSec  Int?   // null → dùng MIN_MOVIE_DURATION_MIN; AI_SERIES mặc định 300
  ageWarning      Boolean @default(false)

model SeriesFollow { userId, seriesId, lastSeenAt, createdAt; @@id([userId, seriesId]) }
```

Một "tập logic" = (seriesId, season, episode). Nhiều Movie cùng tập logic (từ nhiều kênh) → chọn **bản chính** theo:
CONFIRMED > ACTIVE > lượt xem cao > đăng sớm hơn. Các bản còn lại là dự phòng (không hiện trong danh sách).

### 4.2 Nhận diện tập (Agent A — `src/lib/series/**`)

1. `parseEpisodeTitle(title)` (thuần, có test): bắt các mẫu
   `PHẦN 5 - TẬP 7`, `(Mùa 5 - Phần 7)`, `Phần 11`, `MÙA 4`, `SS3`, `P1-4`, `SS 1-4`, `Phần 1-10`, `【Mùa 1–3】`,
   `01-83`, `Part 3 Episodes 16-21`, `PHẦN CUỐI`, `FULL BỘ`, `X GIỜ`… → `{videoKind, seasonFrom/To, episodeFrom/To, seriesTitleGuess}`.
   Quy ước theo nguồn: với kênh kiểu Giấc Mộng ("Mùa X - Phần Y") thì Mùa→season, Phần→episode;
   kiểu Thảo Lác ("Phần X - Tập Y") thì Phần→season, Tập→episode. Cấu hình bằng `Source.numberingStyle` nếu cần.
2. `guessSeries(video)`: so tên đoán được với `Series.title/aliases` (bỏ dấu, bỏ phụ đề sau " - " thứ hai…).
   Mơ hồ → hỏi **Claude Haiku** (`claude-haiku-5-5`) với danh sách ứng viên; thiếu key → để admin.
3. Kết quả lưu `seriesMatch = AUTO`; chỉ video **CONFIRMED** mới hiện trong danh sách tập công khai.
   (GĐ2: cho phép tự xác nhận khi độ tin cậy cao, ví dụ trùng alias + số tập liền mạch.)

### 4.3 Đồng bộ

- Nguồn `AI_SERIES` dùng `minDurationSec` riêng (mặc định 5 phút); bỏ qua TMDB enrich.
- Sau `upsertVideos`: chạy nhận diện tập cho video mới.
- **Phát hiện nhanh qua RSS** `youtube.com/feeds/videos.xml?channel_id=…` (0 quota, 15 video mới nhất):
  route `/api/cron/rss` mỗi giờ, thấy id lạ → `videos.list` (1 unit). Vercel Hobby chỉ cho cron hằng ngày →
  gọi route này bằng GitHub Actions `schedule` (repo đã có workflow) hoặc nâng gói.
- Health check như cũ; khi bản chính bị ẩn → bản dự phòng tự thành bản chính (tính lúc đọc, không cần job).

### 4.4 Giao diện (Agent B)

- `/series` danh sách bộ (lọc: đang ra / hoàn thành, mới cập nhật tập).
- `/series/[slug]`: poster, mô tả, nhãn AI/18+, **tab Mùa**, danh sách tập (đã xem ✓, đang xem dở), nút "Xem tiếp Tập N",
  mục "Xem liền mạch" cho bản gộp; danh sách kênh đăng tải.
- Trang xem tập (`/series/[slug]/[season]-[episode]` hoặc dùng lại `/movies/[slug]` + thanh tập): danh sách tập bên cạnh,
  hết tập → đếm ngược 10s sang tập sau (dùng sự kiện `ended` của player, không phủ lên iframe), nút Tập trước/sau.
- Trang chủ: hàng "Phim AI mới ra tập", hàng "Bộ bạn đang theo dõi".
- `proxy.ts` + `catalogDetailExists`: thêm `/series/:slug` để trả 404 thật.
- Footer + trang `/ban-quyen`.

### 4.5 Tài khoản & quản trị (Agent C)

- Nguồn: chọn `kind`, `minDurationSec`, `ageWarning` khi thêm.
- `/admin/series`: tạo/sửa bộ (tên, alias, poster, trạng thái); **hàng chờ duyệt** video AUTO → xác nhận / sửa mùa-tập / đổi bộ / loại;
  thao tác hàng loạt; gộp hai bộ trùng.
- "Gỡ theo khiếu nại" (video / bộ / nguồn) + nhật ký.
- Theo dõi bộ (`POST/DELETE /api/follow {seriesId}`), huy hiệu "Có tập mới" (so `lastSeenAt`).

## 5. Giai đoạn

| GĐ | Nội dung | Xong khi |
|---|---|---|
| **1 — MVP** | Schema 4.1; `minDurationSec` + `kind` cho nguồn; `parseEpisodeTitle` + test trên tiêu đề thật của bảng §3; gán bộ thủ công + hàng chờ duyệt cơ bản; `/series`, `/series/[slug]`, thanh tập + tự chuyển tập; nhãn AI, link kênh, trang `/ban-quyen` + gỡ theo khiếu nại | Thêm Thảo Lác + Giấc Mộng, duyệt bộ *Thiên Đạo Sụp Đổ* gộp tập từ hai kênh, xem liên tục được |
| **2** ✅ | Đoán bộ tự động (alias + Haiku), bản dự phòng nhiều kênh, theo dõi + huy hiệu tập mới, RSS mỗi giờ, hàng trang chủ | Tập mới xuất hiện trên web < 1–2 giờ sau khi kênh đăng |
| **3** ✅ | Thông báo web push (email: không làm), đoán lịch ra tập, thêm nguồn hàng loạt | Người theo dõi nhận thông báo khi có tập mới |

## 6. Rủi ro

- **Bản quyền** (đã chấp nhận, xem §2): kênh có thể bị xóa hàng loạt → bản dự phòng + health check; phản hồi khiếu nại nhanh.
- **Ghép sai bộ/tập** → mặc định cần admin duyệt; số tập nhảy cóc được cảnh báo trong hàng chờ.
- **Khối lượng duyệt**: ~10 kênh × ~10 video/ngày → GĐ2 phải tự xác nhận được phần lớn.
- Quota YouTube: quét đầy đủ ~15 kênh ≈ 200–300 unit; hằng ngày chỉ vài chục unit. Không đáng lo.

## 7. Trạng thái GĐ2 (2026-12-05)

Đã làm:
- **Đoán bộ**: khớp tên/alias như GĐ1, ghi `seriesGuessBy = ALIAS`. Video mới chưa khớp được gửi cho Claude Haiku
  (`claude-haiku-5-5`, `src/lib/ai/series-match.ts`, tối đa `AI_SERIES_GUESS_LIMIT` = 20 video/lần đồng bộ, danh sách bộ
  được cache prompt). Chỉ câu trả lời `confidence = high` được ghi, dạng gợi ý AUTO + `seriesGuessBy = AI`; **luôn chờ admin**
  (hàng chờ có nhãn "AI đoán bộ"). Không có `ANTHROPIC_API_KEY` thì bỏ qua bước này.
- **Tự xác nhận** (`src/lib/series/auto-confirm.ts`, thuần, có test): chỉ tập lẻ khớp bằng alias, bộ đã có ít nhất 1 tập admin duyệt,
  số tập chưa có, và nối tiếp liền mạch (tập trước đã CONFIRMED, hoặc tập 1 của mùa ngay sau mùa cuối). Bản trùng, bản gộp,
  nhảy cóc, gợi ý AI vẫn vào hàng chờ. Chạy sau mỗi lần đồng bộ và sau khi admin xác nhận (báo số tập tự xác nhận thêm).
  Admin "đưa về hàng chờ" xóa `seriesGuessBy` để máy không tự đăng lại.
- `Movie.seriesConfirmedAt` = lúc tập được công khai (admin hoặc tự xác nhận).
- **Theo dõi**: `SeriesFollow(userId, seriesId, lastSeenAt)`, `/api/follow` (POST/DELETE), nút "Theo dõi" ở trang bộ.
  Mở trang bộ thì cập nhật `lastSeenAt` (qua `after()`). Trang chủ có hàng "Bộ bạn đang theo dõi", thẻ có nhãn "N tập mới"
  (tập có `seriesConfirmedAt > lastSeenAt`), bộ có tập mới đứng trước.
- **RSS mỗi giờ**: `checkRssFeeds` đọc RSS (miễn phí, ~15 video mới nhất) của mọi nguồn đang bật, chỉ gọi `videos.list` cho id
  chưa có rồi đi qua `upsertVideos` như đồng bộ thường. Route `GET /api/cron/rss`, kích hoạt bởi `.github/workflows/rss-cron.yml`
  (phút 7 mỗi giờ; Vercel Hobby chỉ cho cron mỗi ngày). Ghi SyncLog `RSS` chỉ khi có video mới hoặc lỗi.
  Từ 2026-12-06 thêm kích hoạt theo lượt truy cập (`POST /api/tick`, bảng `CronState`) vì tài khoản GitHub bị khóa Actions;
  workflow vẫn giữ làm dự phòng.
- Bản dự phòng nhiều kênh đã có từ GĐ1 (`groupEpisodes`).

Cần cấu hình để "tập mới lên web < 1–2 giờ": secret `CRON_SECRET` + biến `SITE_URL` trên GitHub (Actions), `YOUTUBE_API_KEY`
và `CRON_SECRET` trên Vercel; `ANTHROPIC_API_KEY` nếu muốn Haiku đoán bộ. Điều kiện để tập mới tự lên: admin đã duyệt ít nhất
một tập của bộ và tên bộ trong tiêu đề khớp alias.

## 8. Trạng thái GĐ3 (2026-12-05)

Người dùng chốt: **chỉ web push**, không gửi email (không cần dịch vụ/tài khoản bên ngoài).

Đã làm:
- **Web push**: `PushEndpoint` (mỗi thiết bị, tối đa 10/người), service worker `public/sw.js` (chỉ xử lý push và bấm vào
  thông báo, không cache), `POST/DELETE /api/push`, nút "Bật thông báo tập mới" cạnh "Theo dõi" ở trang bộ và ở tab mới
  `/me/following`. `notifyNewEpisodes` chạy sau `/api/cron/rss` (mỗi giờ) và `/api/cron/sync`: gom tập công khai chưa báo
  (`Movie.pushNotifiedAt`), đánh dấu trước để không gửi trùng, gửi một thông báo mỗi bộ (link tới tập mới sớm nhất), chỉ
  báo tập đăng trong 3 ngày. Endpoint bị giới hạn ở dịch vụ push của trình duyệt (chống SSRF); endpoint hết hạn tự xóa.
  iPhone/iPad chỉ nhận được khi người dùng "Thêm vào MH chính" — nút hiện hướng dẫn này.
- **Đoán lịch ra tập** (`src/lib/series/schedule.ts`, thuần, có test): nhịp (hằng ngày / thứ trong tuần / khoảng N ngày),
  giờ thường đăng, số tập mỗi lần, ngày dự kiến tập sau; hiện ở trang bộ đang ra, ẩn khi bộ im lặng quá lâu.
- **Thêm nguồn hàng loạt**: `/admin/sources` → "Thêm nhiều nguồn cùng lúc", tối đa 30 dòng, dùng chung cài đặt, bỏ dòng trùng
  và dòng `#`, báo kết quả từng dòng; dừng khi hết quota. Chỉ tạo nguồn, không đồng bộ ngay.

Cần cấu hình: chạy `npm run push:keys` **một lần**, đặt `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (và nên đặt `VAPID_SUBJECT`
hoặc `CONTACT_EMAIL`) trên Vercel. Đổi khóa sau này sẽ làm mất mọi đăng ký thông báo đã có.

Chưa làm (để sau nếu cần): email; gộp hai bộ trùng (mục 4.5).
