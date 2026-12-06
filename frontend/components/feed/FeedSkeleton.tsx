import { LoadingBar, Window } from "@/components/ui/Window";

export function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Window title="loading feed" code="loading">
        <LoadingBar label="Loading feed" />
      </Window>
      <div className="nb-card space-y-3 p-4" aria-hidden>
        <div className="flex items-center gap-3">
          <div className="nb-skeleton size-11 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="nb-skeleton h-3.5 w-32" />
            <div className="nb-skeleton h-3 w-16" />
          </div>
        </div>
        <div className="nb-skeleton aspect-[5/4]" />
      </div>
    </div>
  );
}
