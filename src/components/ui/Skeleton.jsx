// Primitive — every skeleton block is just this div with the shimmer class
function Sk({ className = '' }) {
  return <div className={`sk ${className}`} aria-hidden="true" />
}

// ─── Primitives ────────────────────────────────────────────────────────────

export function SkeletonText({ className = 'h-3 w-full' }) {
  return <Sk className={`rounded-full ${className}`} />
}

export function SkeletonBadge({ className = 'h-5 w-16' }) {
  return <Sk className={`rounded-full ${className}`} />
}

// ─── Shuttle / Fleet card (StudentHome + AdminDashboard) ───────────────────

export function ShuttleCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-navy/10 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <SkeletonText className="h-4 w-28" />
        <SkeletonBadge className="h-5 w-16" />
      </div>
      <SkeletonText className="h-3 w-36 mt-2" />
      <SkeletonText className="h-3 w-24 mt-2" />
    </div>
  )
}

// ─── Alert history card (AlertFeed) ───────────────────────────────────────

export function AlertHistoryCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-navy/10 p-4">
      <div className="flex items-center justify-between mb-2">
        <SkeletonText className="h-3.5 w-40" />
        <SkeletonBadge className="h-4 w-12" />
      </div>
      <SkeletonText className="h-3 w-full mt-1.5" />
      <SkeletonText className="h-2.5 w-48 mt-2" />
    </div>
  )
}

// ─── Request row card (MyRequests + AdminRequests) ─────────────────────────

export function RequestRowSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-navy/10 shadow-sm p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <SkeletonText className="h-4 w-3/4" />
          <SkeletonText className="h-3 w-1/2" />
        </div>
        <SkeletonBadge className="h-5 w-20 shrink-0" />
      </div>
    </div>
  )
}

// ─── Driver schedule row (DriverSchedule) ─────────────────────────────────

export function ScheduleRowSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-navy/10 shadow-sm p-5">
      <div className="flex justify-between items-start gap-3">
        <div className="flex-1 space-y-2">
          <SkeletonText className="h-4 w-3/4" />
          <SkeletonText className="h-3 w-1/3" />
        </div>
        <SkeletonText className="h-3 w-20 mt-1 shrink-0" />
      </div>
    </div>
  )
}

// ─── Stat card (AdminDashboard) ────────────────────────────────────────────

export function AdminStatSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-navy/10 shadow-sm p-5 text-center">
      <Sk className="h-9 w-14 mx-auto rounded-lg" />
      <SkeletonText className="h-2.5 w-24 mx-auto mt-2" />
    </div>
  )
}

// ─── Driver assignment row (AdminDashboard) ────────────────────────────────

export function AdminDriverRowSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-navy/10 shadow-sm p-4 flex items-center justify-between gap-4">
      <div className="flex-1 space-y-2">
        <SkeletonText className="h-4 w-32" />
        <SkeletonText className="h-3 w-44" />
      </div>
      <Sk className="h-9 w-36 rounded-lg shrink-0" />
    </div>
  )
}
