export default function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6" aria-busy aria-label="Đang tải">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="aspect-[2/3] animate-pulse rounded-lg bg-neutral-800" />
      ))}
    </div>
  );
}
