// Skeleton shown while an admin page loads (also gives each page its own Suspense boundary).
export default function AdminLoading() {
  return (
    <div className="px-4 py-8 sm:px-8 lg:px-12" aria-busy="true" aria-label="Loading">
      <div className="mb-8 border-b border-ink pb-6">
        <div className="h-3 w-24 animate-pulse bg-bone" />
        <div className="mt-4 h-12 w-72 animate-pulse bg-bone" />
      </div>
      <div className="space-y-px">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-16 animate-pulse bg-bone/70" />
        ))}
      </div>
    </div>
  );
}
