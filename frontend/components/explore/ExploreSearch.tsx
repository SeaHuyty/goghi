"use client";

import Form from "next/form";
import { useSearchParams } from "next/navigation";
import { SearchIcon } from "@/components/ui/Icons";
import { MAX_QUERY_LENGTH } from "@/lib/search";

export function ExploreSearch() {
  return <ExploreSearchView query={useSearchParams().get("q") ?? ""} />;
}

export function ExploreSearchView({ query = "" }: { query?: string }) {
  return (
    <Form action="/explore" role="search" className="mb-6">
      <label className="nb-input flex h-12 items-center gap-2.5 overflow-hidden pl-4 pr-1.5 focus-within:shadow-brut">
        <SearchIcon className="size-5 shrink-0" />
        <span className="sr-only">Search photos and people</span>
        <input
          key={query}
          type="search"
          name="q"
          defaultValue={query}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Search"
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
        />
        <button type="submit" className="nb-btn nb-btn-ink shrink-0 px-4 py-1.5 text-xs">
          Search
        </button>
      </label>
    </Form>
  );
}
