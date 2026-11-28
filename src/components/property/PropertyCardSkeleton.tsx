"use client";

export function PropertyCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E8DFD1] bg-white">
      <div className="skeleton-shimmer aspect-[16/10] w-full" />
      <div className="space-y-3 p-5">
        <div className="flex justify-between">
          <div className="skeleton-shimmer h-3 w-28 rounded" />
          <div className="skeleton-shimmer h-4 w-16 rounded" />
        </div>
        <div className="skeleton-shimmer h-6 w-3/4 rounded" />
        <div className="skeleton-shimmer h-3 w-1/2 rounded" />
        <div className="skeleton-shimmer h-14 w-full rounded-xl" />
        <div className="skeleton-shimmer h-8 w-full rounded" />
        <div className="flex gap-2 pt-2">
          <div className="skeleton-shimmer h-10 flex-1 rounded-xl" />
          <div className="skeleton-shimmer h-10 w-28 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
