import { TROPE_TAGS, WORLD_TAGS, type TagDef } from "@/lib/series/tags";
import { cx } from "@/components/ui/cx";

/** Label checkboxes (name="tags"), grouped Thế giới / Mô-típ. Plain markup: usable inside any ActionForm. */
export default function TagCheckboxes({ selected, compact = false }: { selected: readonly string[]; compact?: boolean }) {
  const group = (title: string, tags: readonly TagDef[], tone: string) => (
    <fieldset className="space-y-2">
      <legend className="text-caption font-semibold uppercase tracking-wider text-subtle">{title}</legend>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <label
            key={t.slug}
            className={cx(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-2.5 text-xs text-foreground/85 transition",
              "has-[:checked]:text-foreground hover:border-accent/50",
              tone,
              compact ? "h-7" : "h-8",
            )}
          >
            <input type="checkbox" name="tags" value={t.slug} defaultChecked={selected.includes(t.slug)} className="accent-[var(--color-accent)]" />
            {t.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="space-y-3">
      {group("Thế giới", WORLD_TAGS, "has-[:checked]:border-violet-400/60 has-[:checked]:bg-violet-400/10")}
      {group("Mô-típ", TROPE_TAGS, "has-[:checked]:border-teal-400/60 has-[:checked]:bg-teal-400/10")}
    </div>
  );
}
