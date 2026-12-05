# CineTube — Phase 4: Làm mới giao diện (bắt mắt · dịu mắt · mobile-first)

Ngày lập: 2026-12-05. Tiếp nối `PLAN-phase2-ui.md` (design system, header, hero, chế độ rạp đã xong) và
`PLAN-ai-series.md` (phim AI nhiều tập). Chỉ bắt đầu code **sau khi GĐ1 phim AI được merge**, vì hai việc cùng sửa
`app/movies/[slug]`, `components/series/**` và `components/player/**`.

## 1. Hiện trạng (đọc code)

| # | Vấn đề | Nơi |
|---|---|---|
| U1 | **Độ tương phản gắt khi xem lâu**: nền gần đen tuyệt đối `#0a0a0f` với chữ gần trắng `#ececf1` gây lóa viền chữ (halation) trong phòng tối; gold `#f5b301` dùng cho cả mảng lớn (nút, glow) nên chói. | `globals.css` `@theme` |
| U2 | Chữ phụ `--color-subtle #6e6e82` trên nền tối chỉ đạt khoảng 3.9:1, dưới mức 4.5:1 cho chữ nhỏ, nên người đọc phải căng mắt. | `globals.css`, nhiều component |
| U3 | Trang xem phim: ảnh nền mờ lấy từ poster vẫn sáng và nhiều màu ngay sau player, làm mắt phân tán. Chế độ rạp phải bấm tay. | `app/movies/[slug]/page.tsx`, `WatchStage.tsx` |
| U4 | Mobile chỉ có menu hamburger (drawer). Không có thanh điều hướng dưới đáy nên thao tác một tay khó. | `layout/MobileNav.tsx`, `Header.tsx` |
| U5 | Trang xem tập trên mobile: danh sách tập (`EpisodeRail`) nằm sau tiêu đề, nút và mô tả, nên phải cuộn xa mới thấy tập kế. Khi cuộn xuống, player trôi mất. | `app/movies/[slug]/page.tsx` |
| U6 | Bộ phim dài (100+ tập): `EpisodeList` hiển thị lưới thẻ lớn, nên phải cuộn rất dài để tìm một tập. Chưa có ô chọn số tập nhanh. | `components/series/EpisodeList.tsx` |
| U7 | Trang chủ chưa đặt "Xem tiếp" lên đầu cho người đã đăng nhập. Thẻ phim AI chưa có nhãn "Tập mới" hay tiến độ xem. | `app/page.tsx`, `SeriesCard.tsx` |
| U8 | Chưa có manifest PWA (thêm vào màn hình chính) và chưa xử lý vùng an toàn (tai thỏ, thanh home iOS). | `app/` |

## 2. Mục tiêu và ràng buộc

- **Dịu mắt khi xem lâu**: tương phản vừa đủ (chữ chính khoảng 14–15:1 thay vì khoảng 17:1 hiện nay, chữ phụ ≥ 4.5:1), ít điểm sáng quanh player, ít chuyển động thừa.
- **Bắt mắt**: dùng ảnh phim làm điểm nhấn, chỉ dùng màu nhấn cho CTA và trạng thái, có chuyển động nhỏ khi tương tác.
- **Mobile-first 360px**: thao tác chính trong vùng ngón cái, vùng chạm ≥ 44px, xem tập liên tục bằng một tay.
- **Ràng buộc pháp lý giữ nguyên**: không phủ hay che iframe YouTube, không áp `filter` hay overlay lên video, không tự vẽ control lên player. Làm tối hay đổi màu chỉ áp cho **phần trang bên ngoài khung player**.
- Không thêm dependency, không đổi schema DB. Giữ a11y (focus-visible, `prefers-reduced-motion`, trang danh sách chạy không cần JS).

## 3. Bảng task

### Vòng 0: Token "dịu mắt" (làm trước, mọi vòng sau dựa vào)
| ID | Việc | File |
|---|---|---|
| T1 | Đổi palette tối: nền `#0e0f13` (xám than, hơi ấm), surface `#16171d`/`#1e1f27`/`#282a33`; chữ chính `#e4e4ea`, `muted` `#a6a7b4`, `subtle` nâng lên khoảng `#8a8b9a` (≥ 4.5:1). Kiểm tra lại toàn bộ cặp màu bằng script tính contrast trong `tests/ui/`. | `globals.css`, `tests/ui/contrast.test.ts` (mới) |
| T2 | Gold chỉ cho CTA, trạng thái active và tiến độ; giảm `shadow-glow`. Thêm token `--color-accent-soft` (gold 12%) cho nền chip/badge. | `globals.css`, `ui/Button.tsx`, `ui/Badge.tsx` |
| T3 | Typography đọc lâu: body 15px trên mobile và 16px từ `sm`, `line-height 1.6` cho mô tả, giới hạn đoạn mô tả khoảng 70ch. Số tập dùng `tabular-nums`. | `globals.css`, `app/layout.tsx` |
| T4 | Chuyển động: rà mọi `animate-*`/`transition`; hero carousel không tự chạy khi `prefers-reduced-motion`, đã có nhưng cần test lại. Thời lượng ≤ 240ms, không dùng parallax. | `catalog/HeroCarousel.tsx`, `globals.css` |

### Vòng 1: Xem phim không mỏi mắt
| ID | Việc | File |
|---|---|---|
| W1 | **Tự "tắt đèn"**: khi player PLAYING liên tục 5 giây, trang ngoài khung player tối dần (backdrop *phía sau* khung, như chế độ rạp hiện tại) và header mờ đi. Khi PAUSED/ENDED, cuộn trang hoặc chạm thì sáng lại. Có nút bật/tắt, lưu vào `localStorage`, mặc định bật. | `player/WatchStage.tsx`, `player/YouTubePlayer.tsx` (phát sự kiện trạng thái qua context) |
| W2 | Ảnh nền trang xem: tối hơn (`brightness ~0.35`, blur mạnh hơn), gradient phủ kín vùng ngay sau player, không còn mảng sáng sát viền khung. | `app/movies/[slug]/page.tsx` |
| W3 | Thẻ đếm ngược tập kế (`NextEpisodeCountdown`) dùng màu trầm, có ảnh thumbnail tập kế, nút "Xem ngay" to (≥ 44px). Vẫn nằm **dưới** iframe. | `player/NextEpisodeCountdown.tsx` |
| W4 | Ghi nhớ lựa chọn: chế độ rạp, tắt đèn và tự chuyển tập (bật/tắt) lưu theo thiết bị. | `WatchStage.tsx` |

### Vòng 2: Mobile-first
| ID | Việc | File |
|---|---|---|
| M1 | **Thanh tab dưới đáy** (< `md`): Trang chủ · Phim AI · Tìm kiếm · Tủ phim/Tài khoản. Có `aria-current`, tính `env(safe-area-inset-bottom)`, ẩn khi cuộn xuống và hiện khi cuộn lên. Ẩn khi đang "tắt đèn". Hamburger vẫn giữ cho thể loại và trang phụ. | `layout/BottomNav.tsx` (mới), `app/layout.tsx`, `nav-shared.tsx` |
| M2 | **Trang xem tập trên mobile**: player `sticky top-0` khi cuộn (vẫn là iframe gốc, không dùng mini-player hay overlay). Ngay dưới player có hàng điều hướng gồm ‹ Tập trước · "Mùa 5 · Tập 9" · Tập sau ›. Tiếp theo là **dải tập cuộn ngang**, tập đang xem ở giữa. Tiêu đề, nút và mô tả (thu gọn "Xem thêm") đặt sau. | `app/movies/[slug]/page.tsx`, `series/EpisodeRail.tsx` |
| M3 | **Chọn tập nhanh** cho bộ dài: lưới số tập (1, 2, 3…) dạng ô vuông 44px, chia khoảng "1–50 / 51–100" theo tab. Tập đã xem có dấu ✓, tập đang xem dở có vạch tiến độ. Thẻ lớn có ảnh vẫn dùng trên desktop hoặc chuyển qua nút "Dạng lưới / Dạng số". | `series/EpisodeList.tsx`, `series/EpisodeNumberGrid.tsx` (mới) |
| M4 | Chip chọn mùa dính trên đầu khi cuộn trang bộ phim, cuộn ngang được, mùa đang xem được tô. | `series/EpisodeList.tsx` |
| M5 | Vùng chạm ≥ 44px cho toàn bộ nút, chip và link trong thẻ; kiểm bằng script đo trên trình duyệt ở 360px. | `ui/Button.tsx`, `ui/Badge.tsx` |
| M6 | PWA nhẹ: `app/manifest.ts` (tên, icon, `display: standalone`, theme-color), `viewport-fit=cover` và padding safe-area cho header/bottom nav. Không có service worker hay offline (video vẫn phát từ YouTube). | `app/manifest.ts` (mới), `app/layout.tsx` |

### Vòng 3: Bắt mắt hơn
| ID | Việc | File |
|---|---|---|
| E1 | Trang chủ: người đã đăng nhập thấy hàng **"Xem tiếp"** ngay dưới hero (thẻ có vạch tiến độ và nhãn "Tập 9 · còn 12 phút"). Hàng "Phim AI mới ra tập" thứ hai. | `app/page.tsx`, `lib/user.ts` |
| E2 | `SeriesCard`: poster 2:3 có gradient đáy, nhãn **"Tập mới"** (tập CONFIRMED trong 3 ngày; tính ở query để không xung đột `cacheComponents`), số tập mới nhất, vạch tiến độ nếu đã xem. | `series/SeriesCard.tsx`, `lib/series/catalog.ts` |
| E3 | Hero trang bộ phim: ảnh nền lớn, tiêu đề display, hàng meta (số mùa, số tập, trạng thái, kênh), nút chính "Xem tiếp Tập N" nổi bật, nút phụ "Từ đầu". | `app/series/[slug]/page.tsx` |
| E4 | Hiệu ứng nhỏ: thẻ nhấc nhẹ khi hover (desktop) hoặc scale khi nhấn (mobile, `active:`), skeleton có shimmer nhẹ (tắt khi reduced-motion), toast trượt lên. | `catalog/MovieCardItem.tsx`, `ui/Skeleton.tsx` |
| E5 | Trạng thái rỗng và lỗi có minh họa, thống nhất với phase 2 (404 đã có): danh sách tập trống, tìm kiếm không có kết quả. | `ui/EmptyState.tsx` |

### Vòng QA
| ID | Việc |
|---|---|
| Q1 | `npm run typecheck`, `npm test` (gồm test contrast và test helper mới như chia khoảng tập, trạng thái tắt đèn), `npm run lint`, `npm run build`. |
| Q2 | Trình duyệt ở 360 / 390 / 768 / 1024 / 1440: không tràn ngang; bottom nav không che nội dung; player sticky không đè thẻ đếm ngược; tắt đèn bật/tắt đúng; Esc và chạm thoát được. |
| Q3 | Kiểm tra **không có phần tử nào nằm đè lên iframe** (dùng `elementFromPoint` tại tâm và bốn góc khung player trong mọi trạng thái: thường, rạp, tắt đèn, sticky). |
| Q4 | Lighthouse mobile: Accessibility ≥ 95, không còn lỗi contrast; LCP trang chủ không xấu đi so với hiện tại. Chụp ảnh trước và sau. |

## 4. Thứ tự và ước lượng

| Vòng | Việc | Phụ thuộc | Ước lượng |
|---|---|---|---|
| 0 | T1–T4 | GĐ1 phim AI đã merge | 0,5 ngày |
| 1 | W1–W4 | Vòng 0 | 1 ngày |
| 2 | M1–M6 | Vòng 0 (M2/M3 nên làm cùng W1 vì cùng sửa trang xem) | 1,5 ngày |
| 3 | E1–E5 | Vòng 0 | 1 ngày |
| QA | Q1–Q4 | tất cả | 0,5 ngày |

Vòng 1 và 2 đều sửa trang xem phim nên làm tuần tự. Vòng 3 có thể chạy song song với Vòng 1+2 nếu tách worktree.

## 5. Quyết định

Người dùng đồng ý plan ngày 2026-12-05, không chỉnh điểm nào, nên lấy phương án mặc định đã ghi trong plan:
tắt đèn tự động **bật mặc định** (có nút tắt), **có** thanh tab dưới đáy trên mobile, **chỉ theme tối** dịu mắt
(theme sáng để sau), palette mới **áp thẳng**, kèm ảnh chụp trước/sau trong báo cáo.

Các câu hỏi gốc:

1. **Tự "tắt đèn" khi phát** (W1): mặc định bật, hay chỉ bật khi người dùng chọn?
2. **Thanh tab dưới đáy trên mobile** (M1): đồng ý thay hamburger làm điều hướng chính?
3. **Theme sáng**: phase 2 đã hoãn. Phase này vẫn chỉ làm theme tối dịu mắt, hay thêm theme sáng theo hệ thống?
4. Palette mới (T1) đổi nền từ đen sang **xám than hơi ấm**. Có muốn xem bản so sánh trước/sau ở `/dev/ui` trước khi áp toàn site?

## 6. Trạng thái (2026-12-05)

| Vòng | Kết quả |
|---|---|
| 0 | Xong T1–T3: palette xám than ấm, `accent-soft`, glow nhẹ hơn, tiện ích `prose-read` cho đoạn mô tả, `tests/ui/contrast.test.ts`. T4 không cần sửa: `prefers-reduced-motion` đã tắt chuyển động toàn cục. |
| 1 | Xong W1–W4: tự tắt đèn sau 5 giây phát (`WatchStage` + `watch-prefs.ts`, lưu `localStorage`), nút "Tự tắt đèn", nền trang xem tối hơn, thẻ tập kế có ảnh và công tắc "Tự chuyển tập". |
| 2 | Xong M1–M6: `BottomNav`, player dính dưới header trên mobile, `EpisodeStrip` (< lg), `EpisodeNumberGrid` (khoảng 50 tập), chip mùa dính, nút 44px trên mobile, `manifest.ts`, safe-area. |
| 3 | Xong một phần: hàng "Xem tiếp" đã có sẵn; nút "Xem từ đầu" và "Chọn tập" ở trang bộ; skeleton shimmer; nhấn thẻ co lại trên mobile. **Hoãn**: nhãn "Tập mới" (cần giờ hiện tại khi render, xung đột `cacheComponents`), tiến độ trên `SeriesCard`, E5 trạng thái rỗng có minh họa. |
| QA | typecheck, lint, 284 test, build đều sạch. Trình duyệt ở 375px và 1280px: không tràn ngang; 5 điểm trên khung player đều trúng iframe khi dính; tắt đèn bật sau khoảng 5 giây (header mờ, bottom nav ẩn). Chưa chạy Lighthouse; chưa xem được thẻ đếm ngược thật vì dữ liệu thử dùng video ID giả. |
