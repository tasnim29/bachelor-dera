export function Loading() {
  return (
    <div role="status">
      <span className="sr-only">Opening your mess…</span>
      <div className="skeleton h-48" />
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-24" />
        ))}
      </div>
    </div>
  );
}
