import { SERIES_STATUS } from "@/lib/constants";
import { parseAliases } from "@/lib/series/parse";
import { createSeriesAction, updateSeriesAction } from "@/app/admin/series-actions";
import ActionForm from "@/components/admin/ActionForm";
import SubmitButton from "@/components/admin/SubmitButton";
import { Input, Select, Textarea } from "@/components/ui/Input";

type SeriesValues = {
  id: string;
  title: string;
  aliases: string;
  description: string;
  posterUrl: string | null;
  status: string;
  ageWarning: boolean;
};

/** Create (no `series`) or edit a series. */
export default function SeriesForm({ series }: { series?: SeriesValues }) {
  const p = series ? `series-${series.id}` : "series-new";
  return (
    <ActionForm
      action={series ? updateSeriesAction : createSeriesAction}
      className="space-y-3"
      title={series ? "Đã lưu bộ phim" : "Đã tạo bộ phim"}
    >
      <>
          {series ? <input type="hidden" name="seriesId" value={series.id} /> : null}
          <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
            <label className="space-y-1.5 text-sm">
              <span className="block font-medium text-foreground/90">Tên bộ phim (tên chuẩn)</span>
              <Input id={`${p}-title`} name="title" required minLength={2} maxLength={200} defaultValue={series?.title} placeholder="Thiên Đạo Sụp Đổ" />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="block font-medium text-foreground/90">Trạng thái</span>
              <Select id={`${p}-status`} name="status" defaultValue={series?.status ?? SERIES_STATUS.ONGOING}>
                <option value={SERIES_STATUS.ONGOING}>Đang ra</option>
                <option value={SERIES_STATUS.COMPLETED}>Hoàn thành</option>
              </Select>
            </label>
          </div>
          <label className="block space-y-1.5 text-sm">
            <span className="block font-medium text-foreground/90">Tên khác (mỗi dòng một tên)</span>
            <Textarea
              id={`${p}-aliases`}
              name="aliases"
              rows={3}
              defaultValue={series ? parseAliases(series.aliases).join("\n") : ""}
              placeholder={"Thiên Đạo Sụp Đổ - Từ Phàm Nhân Ta Nghịch Thiên Tu Đạo\nTên mà kênh khác dùng cho cùng bộ phim"}
            />
            <span className="block text-xs text-muted">
              Dùng để tự đề xuất video vào bộ này. So khớp không phân biệt hoa thường/dấu, theo cả tên đầy đủ và phần trước “ - ”.
            </span>
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="block font-medium text-foreground/90">Giới thiệu</span>
            <Textarea id={`${p}-desc`} name="description" rows={3} maxLength={5000} defaultValue={series?.description} />
          </label>
          <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
            <label className="space-y-1.5 text-sm">
              <span className="block font-medium text-foreground/90">Ảnh poster (URL https, tùy chọn)</span>
              <Input id={`${p}-poster`} name="posterUrl" type="url" defaultValue={series?.posterUrl ?? ""} placeholder="https://i.ytimg.com/…" />
            </label>
            <label className="flex items-center gap-2 self-end pb-3 text-sm text-foreground/90">
              <input type="checkbox" name="ageWarning" defaultChecked={series?.ageWarning} className="size-4 accent-[var(--color-accent)]" />
              Cảnh báo 18+
            </label>
          </div>
          <SubmitButton>
            {series ? "Lưu thay đổi" : "Tạo bộ phim"}
          </SubmitButton>
        </>
    </ActionForm>
  );
}
