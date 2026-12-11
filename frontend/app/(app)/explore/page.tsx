import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { ExploreSearch, ExploreSearchView } from "@/components/explore/ExploreSearch";
import { ImageGrid } from "@/components/explore/ImageGrid";
import { PeopleResults } from "@/components/explore/PeopleResults";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { getRandomTiles, searchTiles, type ExploreTile } from "@/lib/api/explore";
import { ApiError } from "@/lib/api/http";
import { searchUsers } from "@/lib/api/users";
import type { Author } from "@/lib/types";
import { cleanQuery } from "@/lib/search";

export const metadata: Metadata = { title: "Explore · Goghi" };

type SearchParams = PageProps<"/explore">["searchParams"];

function Bar({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
      <p className="nb-caption min-w-0 truncate font-bold text-muted">{children}</p>
      {action}
    </div>
  );
}

async function GridLoader({ searchParams }: { searchParams: SearchParams }) {
  const query = cleanQuery((await searchParams).q);
  await connection();

  let tiles: ExploreTile[];
  let people: Author[] = [];
  try {
    if (query) {
      // People search is best-effort: if user-service is down, photo results still show.
      [tiles, people] = await Promise.all([searchTiles(query), searchUsers(query).catch(() => [])]);
    } else {
      tiles = await getRandomTiles();
    }
  } catch (e) {
    // A 401 already redirected to login inside request(); anything else means a service is down.
    if (!(e instanceof ApiError)) throw e;
    return (
      <div className="nb-card">
        <EmptyState doodle="coffee" title={query ? "Search is unavailable" : "Couldn’t load photos"}>
          Try again in a moment.
        </EmptyState>
      </div>
    );
  }

  if (!query) {
    return (
      <>
        {tiles.length > 0 ? (
          <ImageGrid tiles={tiles} />
        ) : (
          <div className="nb-card">
            <EmptyState doodle="plant" title="No photos yet">
              Photos people share will show up here.
            </EmptyState>
          </div>
        )}
      </>
    );
  }

  if (tiles.length === 0) {
    return (
      <>
        <PeopleResults people={people} />
        <div className="nb-card">
          <EmptyState doodle="reading" title="No matching photos">
            Nothing matched “{query}”. Try other words, or describe the scene more simply.
          </EmptyState>
        </div>
      </>
    );
  }

  return (
    <>
      <PeopleResults people={people} />
      <Bar>
        We found {tiles.length} {tiles.length === 1 ? "post" : "posts"}
      </Bar>
      <ImageGrid tiles={tiles} />
    </>
  );
}

function GridSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading posts">
      <div className="mb-3 h-9" />
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="nb-skeleton aspect-square" />
        ))}
      </div>
    </div>
  );
}

export default function ExplorePage(props: PageProps<"/explore">) {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6 sm:pb-16">
      <PageHeading index="4" title="Explore" />
      <Suspense fallback={<ExploreSearchView />}>
        <ExploreSearch />
      </Suspense>
      <Suspense fallback={<GridSkeleton />}>
        <GridLoader searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
