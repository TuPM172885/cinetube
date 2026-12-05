import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge, ChipLink } from "@/components/ui/Badge";
import { Card, CardHeader, StatCard } from "@/components/ui/Card";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/Input";
import { TabNav } from "@/components/ui/Tabs";
import Tooltip from "@/components/ui/Tooltip";
import Spinner from "@/components/ui/Spinner";
import EmptyState from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { FilmIcon, PlayIcon, PlusIcon, ShareIcon, StarIcon } from "@/components/ui/Icons";
import ToastDemo from "./ToastDemo";

export const metadata: Metadata = { title: "UI kit", robots: { index: false, follow: false } };

const SWATCHES = [
  ["background", "bg-background"],
  ["surface", "bg-surface"],
  ["surface-2", "bg-surface-2"],
  ["surface-3", "bg-surface-3"],
  ["accent", "bg-accent"],
  ["accent-strong", "bg-accent-strong"],
  ["success", "bg-success"],
  ["warning", "bg-warning"],
  ["danger", "bg-danger"],
  ["info", "bg-info"],
  ["muted", "bg-muted"],
  ["subtle", "bg-subtle"],
] as const;

/** Living style guide for the design system (dev only; 404 in production). */
export default function UiKitPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <Badge tone="accent">Chỉ môi trường dev</Badge>
        <h1 className="text-display font-extrabold text-foreground">CineTube UI kit</h1>
        <p className="max-w-2xl text-muted">
          Token trong <code className="text-accent">src/app/globals.css</code>, thành phần trong{" "}
          <code className="text-accent">src/components/ui/</code>. Dùng chúng thay cho màu Tailwind thô.
        </p>
      </header>

      <Section title="Màu">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {SWATCHES.map(([name, cls]) => (
            <div key={name} className="overflow-hidden rounded-xl border border-line">
              <div className={`h-14 ${cls}`} />
              <p className="bg-surface px-3 py-2 text-xs text-muted">{name}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Chữ">
        <div className="space-y-2">
          <p className="text-display font-extrabold">Display — Phim nổi bật</p>
          <p className="text-title font-bold">Title — Kho phim</p>
          <p className="text-base">Body — Cô bé chăn cừu và chú chó trung thành.</p>
          <p className="text-sm text-muted">Muted — 2019 · 8 phút · Blender Studio</p>
          <p className="text-caption font-semibold uppercase tracking-widest text-accent">Caption — Mới cập nhật</p>
        </div>
      </Section>

      <Section title="Nút">
        <div className="flex flex-wrap items-center gap-3">
          <Button icon={<PlayIcon width={18} height={18} />}>Xem ngay</Button>
          <Button variant="secondary" icon={<PlusIcon width={18} height={18} />}>
            Danh sách
          </Button>
          <Button variant="outline">Khám phá</Button>
          <Button variant="ghost">Bỏ qua</Button>
          <Button variant="danger">Xóa nguồn</Button>
          <Button loading>Đang đồng bộ</Button>
          <Button disabled>Đã tắt</Button>
          <ButtonLink href="/movies" variant="outline">
            Link dạng nút
          </ButtonLink>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button size="sm">Nhỏ</Button>
          <Button size="md">Vừa</Button>
          <Button size="lg">Lớn</Button>
          <Tooltip label="Chia sẻ">
            <Button size="icon" variant="secondary" aria-label="Chia sẻ" icon={<ShareIcon width={18} height={18} />} />
          </Tooltip>
          <Tooltip label="Thêm vào danh sách" side="bottom">
            <Button size="icon-sm" variant="outline" aria-label="Thêm vào danh sách" icon={<PlusIcon width={16} height={16} />} />
          </Tooltip>
          <Spinner className="text-accent" size={20} />
        </div>
      </Section>

      <Section title="Badge & chip">
        <div className="flex flex-wrap gap-2">
          <Badge>Mặc định</Badge>
          <Badge tone="accent">
            <StarIcon width={11} height={11} /> 8.4
          </Badge>
          <Badge tone="success">Hiển thị</Badge>
          <Badge tone="warning">Chặn vùng</Badge>
          <Badge tone="danger">Đã gỡ</Badge>
          <Badge tone="info">Mới</Badge>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <ChipLink href="/dev/ui" active>
            Tất cả
          </ChipLink>
          <ChipLink href="/genres">Hoạt hình</ChipLink>
          <ChipLink href="/genres">Giả tưởng</ChipLink>
          <ChipLink href="/genres">Gia đình</ChipLink>
        </div>
      </Section>

      <Section title="Form">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="demo-email" label="Email" hint="Dùng để đăng nhập.">
            <Input
              id="demo-email"
              type="email"
              placeholder="ban@example.com"
              aria-describedby={describedBy("demo-email", { hint: true })}
            />
          </Field>
          <Field id="demo-pass" label="Mật khẩu" error="Mật khẩu cần ít nhất 8 ký tự.">
            <Input
              id="demo-pass"
              type="password"
              defaultValue="123"
              aria-invalid
              aria-describedby={describedBy("demo-pass", { error: true })}
            />
          </Field>
          <Field id="demo-sort" label="Sắp xếp">
            <Select id="demo-sort" defaultValue="new">
              <option value="new">Mới cập nhật</option>
              <option value="popular">Xem nhiều</option>
            </Select>
          </Field>
          <Field id="demo-note" label="Ghi chú">
            <Textarea id="demo-note" placeholder="Vài dòng…" />
          </Field>
        </div>
      </Section>

      <Section title="Tabs">
        <div className="space-y-4">
          <TabNav
            label="Ví dụ tab gạch chân"
            items={[
              { href: "/dev/ui", label: "UI kit" },
              { href: "/me/watchlist", label: "Danh sách" },
              { href: "/me/history", label: "Lịch sử" },
            ]}
          />
          <TabNav
            label="Ví dụ tab dạng viên"
            variant="pill"
            className="w-fit"
            items={[
              { href: "/dev/ui", label: "Lưới" },
              { href: "/movies", label: "Danh sách" },
            ]}
          />
        </div>
      </Section>

      <Section title="Card">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Phim đang hiển thị" value="1.284" hint="+32 trong 24 giờ" icon={<FilmIcon width={18} height={18} />} />
          <StatCard label="Nguồn" value="12" hint="2 đang tắt" />
          <StatCard label="Quota hôm nay" value="7%" hint="694 / 10.000 unit" />
        </div>
        <Card className="mt-4">
          <CardHeader
            title="Nguồn phim"
            description="Kênh và playlist YouTube chính chủ."
            action={<Button size="sm">Thêm nguồn</Button>}
          />
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </Card>
      </Section>

      <Section title="Toast">
        <ToastDemo />
      </Section>

      <Section title="Trạng thái rỗng">
        <EmptyState title="Chưa có phim nào" action={<ButtonLink href="/movies">Khám phá kho phim</ButtonLink>}>
          Thêm phim vào danh sách để xem sau.
        </EmptyState>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-caption font-semibold uppercase tracking-[0.2em] text-accent">{title}</h2>
      {children}
    </section>
  );
}
