import { CardGridSkeleton } from "@/components/ui/Skeleton";

export default function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div aria-busy aria-label="Đang tải">
      <CardGridSkeleton count={rows} />
    </div>
  );
}
