import { LoadingBar, Window } from "@/components/ui/Window";

export function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Window title="loading feed…" tone="yellow">
        <LoadingBar label="Loading" />
      </Window>
      <div className="nb-card space-y-3 p-4" aria-hidden>
        <div className="flex items-center gap-3">
          <div className="nb-skeleton size-11 rounded-full" />
          <div className="nb-skeleton h-4 w-32" />
        </div>
        <div className="nb-skeleton aspect-[5/4]" />
      </div>
    </div>
  );
}
