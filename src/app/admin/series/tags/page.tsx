import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { TAG_GROUP, TAG_SOURCE } from "@/lib/constants";
import { sortTagSlugs, TAG_BY_SLUG, TAG_DEFS } from "@/lib/series/tags";
import { retagAllSeriesAction, updateSeriesTagsAction } from "../../series-actions";
import ActionForm from "@/components/admin/ActionForm";
import SubmitButton from "@/components/admin/SubmitButton";
import TagCheckboxes from "@/components/admin/TagCheckboxes";
import { tagToneClass } from "@/components/series/SeriesCard";
import { Card, TableSkeleton } from "@/components/admin/ui";
import { Badge, ChipLink } from "@/components/ui/Badge";
import { cx } from "@/components/ui/cx";

export const metadata = { title: "Nhãn thể loại" };

const FILTERS = [
  { value: "", label: "Tất cả" },
  { value: "no-world", label: "Thiếu nhãn Thế giới" },
  { value: "none", label: "Chưa có nhãn" },
  { value: "admin", label: "Admin chọn tay" },
] as const;

export default function AdminSeriesTagsPage({ searchParams }: PageProps<"/admin/series/tags">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <TagsAdmin searchParams={searchParams} />
    </Suspense>
  );
}

async function TagsAdmin({ searchParams }: Pick<PageProps<"/admin/series/tags">, "searchParams">) {
  await requireAdmin();
  const raw = await searchParams;
  const show = FILTERS.find((f) => f.value === raw.show)?.value ?? "";
  const tagFilter = typeof raw.tag === "string" && TAG_BY_SLUG.has(raw.tag) ? raw.tag : "";

  const rows = await db.series.findMany({
    where: { hiddenByAdmin: false },
    orderBy: { title: "asc" },
    select: { id: true, title: true, tags: { select: { source: true, tag: { select: { slug: true } } } } },
  });
  const all = rows.map((s) => ({
    id: s.id,
    title: s.title,
    tags: sortTagSlugs(s.tags.map((t) => t.tag.slug)),
    byAdmin: s.tags.some((t) => t.source === TAG_SOURCE.ADMIN),
  }));
  const counts = new Map(TAG_DEFS.map((t) => [t.slug, all.filter((s) => s.tags.includes(t.slug)).length]));
  const hasWorld = (tags: string[]) => tags.some((t) => TAG_BY_SLUG.get(t)?.group === TAG_GROUP.WORLD);
  const list = all.filter((s) => {
    if (tagFilter && !s.tags.includes(tagFilter)) return false;
    if (show === "no-world") return !hasWorld(s.tags);
    if (show === "none") return s.tags.length === 0;
    if (show === "admin") return s.byAdmin;
    return true;
  });
  const href = (o: { show?: string; tag?: string }) => {
    const sp = new URLSearchParams();
    const sh = o.show ?? show;
    const tg = o.tag ?? tagFilter;
    if (sh) sp.set("show", sh);
    if (tg) sp.set("tag", tg);
    const q = sp.toString();
    return `/admin/series/tags${q ? `?${q}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <Card title="Gắn nhãn tự động">
        <ActionForm action={retagAllSeriesAction} title="Đã gắn nhãn" className="flex flex-wrap items-center gap-3">
          <>
            <p className="flex-1 text-sm text-muted">
              Gắn lại nhãn cho mọi bộ theo từ khóa trong tên bộ và tên video (và nhờ AI chọn bối cảnh nếu đã cấu hình
              ANTHROPIC_API_KEY). Bộ admin đã chọn tay được giữ nguyên.
            </p>
            <SubmitButton variant="outline" size="sm">
              Gắn lại tất cả
            </SubmitButton>
          </>
        </ActionForm>
      </Card>

      <Card title={`Nhãn của các bộ phim (${list.length}/${all.length})`}>
        <div className="space-y-3">
          <nav aria-label="Lọc" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <ChipLink key={f.value || "all"} href={href({ show: f.value })} active={show === f.value}>
                {f.label}
              </ChipLink>
            ))}
          </nav>
          <nav aria-label="Lọc theo nhãn" className="flex flex-wrap gap-1.5">
            {TAG_DEFS.map((t) => (
              <Link
                key={t.slug}
                href={href({ tag: tagFilter === t.slug ? "" : t.slug })}
                className={cx(
                  "rounded-full border px-2.5 py-0.5 text-xs font-medium",
                  tagToneClass(t.group),
                  tagFilter === t.slug && "ring-2 ring-accent",
                )}
              >
                {t.name} <span className="opacity-60">{counts.get(t.slug)}</span>
              </Link>
            ))}
          </nav>
        </div>

        <ul className="mt-4 divide-y divide-line">
          {list.map((s) => (
            <li key={s.id} className="py-3">
              <details className="group">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1 text-sm font-medium text-foreground group-open:text-accent">{s.title}</span>
                  {s.byAdmin ? <Badge tone="accent">Chọn tay</Badge> : null}
                  {s.tags.length === 0 ? <Badge tone="warning">Chưa có nhãn</Badge> : null}
                  {s.tags.map((slug) => {
                    const t = TAG_BY_SLUG.get(slug)!;
                    return (
                      <span key={slug} className={cx("rounded-full border px-2 py-px text-[0.6875rem] font-medium", tagToneClass(t.group))}>
                        {t.name}
                      </span>
                    );
                  })}
                  <span className="text-xs text-muted">Sửa ▾</span>
                </summary>
                <ActionForm action={updateSeriesTagsAction} title="Đã lưu nhãn" className="mt-3 space-y-3 rounded-xl border border-line p-3">
                  <>
                    <input type="hidden" name="seriesId" value={s.id} />
                    <TagCheckboxes selected={s.tags} compact />
                    <div className="flex items-center gap-3">
                      <SubmitButton size="sm">Lưu nhãn</SubmitButton>
                      <Link href={`/admin/series/${s.id}`} className="text-xs text-accent hover:underline">
                        Mở bộ phim
                      </Link>
                    </div>
                  </>
                </ActionForm>
              </details>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
