// The other tabs become links as their phases are built (docs/roadmap.md).
const upcoming = ["Meals", "Bazar", "Hisab"];

export function TabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 border-t border-ink/15 bg-paper pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-4 text-center">
        <li
          aria-current="page"
          className="flex min-h-16 flex-col justify-center border-t-4 border-marigold text-lg font-bold"
        >
          Home
        </li>
        {upcoming.map((name) => (
          <li key={name} className="flex min-h-16 flex-col justify-center border-t-4 border-transparent text-muted">
            <span className="text-lg leading-tight">{name}</span>
            <span className="text-sm leading-tight">soon</span>
          </li>
        ))}
      </ul>
    </nav>
  );
}
