export function InboxSkeleton() {
  return (
    <ul className="space-y-4 p-4" aria-busy="true" aria-label="Loading conversations">
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="flex items-center gap-3">
          <div className="nb-skeleton size-11 shrink-0 rounded-full" aria-hidden />
          <div className="flex-1 space-y-2">
            <div className="nb-skeleton h-3.5 w-1/3" />
            <div className="nb-skeleton h-3.5 w-2/3" />
          </div>
        </li>
      ))}
    </ul>
  );
}
