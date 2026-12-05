import { NUMBERING_STYLE, SOURCE_KIND } from "@/lib/constants";
import { Input, Select } from "@/components/ui/Input";

export type SourceSettingsValues = {
  kind: string;
  numberingStyle: string | null;
  minDurationSec: number | null;
  ageWarning: boolean;
};

/** Inputs for a source's content settings (names match sourceSettingsSchema). `idPrefix` keeps ids unique per form. */
export default function SourceSettingsFields({ idPrefix, values }: { idPrefix: string; values?: SourceSettingsValues }) {
  const v = values ?? { kind: SOURCE_KIND.MOVIE, numberingStyle: null, minDurationSec: null, ageWarning: false };
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="space-y-1.5 text-sm">
        <span className="block font-medium text-foreground/90">Loại nội dung</span>
        <Select id={`${idPrefix}-kind`} name="kind" defaultValue={v.kind}>
          <option value={SOURCE_KIND.MOVIE}>Phim lẻ (kênh chính chủ)</option>
          <option value={SOURCE_KIND.AI_SERIES}>Phim AI nhiều tập</option>
        </Select>
      </label>
      <label className="space-y-1.5 text-sm">
        <span className="block font-medium text-foreground/90">Kiểu đánh số (phim AI)</span>
        <Select id={`${idPrefix}-style`} name="numberingStyle" defaultValue={v.numberingStyle ?? ""}>
          <option value="">Phần = mùa, Tập = tập (mặc định)</option>
          <option value={NUMBERING_STYLE.PART_EPISODE}>“Phần 5 - Tập 7” (kiểu Thảo Lác)</option>
          <option value={NUMBERING_STYLE.SEASON_PART}>“Mùa 5 - Phần 7” (kiểu Giấc Mộng)</option>
        </Select>
      </label>
      <label className="space-y-1.5 text-sm">
        <span className="block font-medium text-foreground/90">Thời lượng tối thiểu (phút)</span>
        <Input
          id={`${idPrefix}-min`}
          name="minDurationMin"
          type="number"
          min={0}
          max={600}
          inputMode="numeric"
          placeholder="Mặc định: 40 (phim AI: 5)"
          defaultValue={v.minDurationSec === null ? "" : Math.round(v.minDurationSec / 60)}
        />
      </label>
      <label className="flex items-center gap-2 self-end pb-3 text-sm text-foreground/90">
        <input type="checkbox" name="ageWarning" defaultChecked={v.ageWarning} className="size-4 accent-[var(--color-accent)]" />
        Kênh ghi nội dung 18+
      </label>
    </div>
  );
}
