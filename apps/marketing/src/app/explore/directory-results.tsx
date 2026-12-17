'use client';

import { FeaturedLink } from './featured-link';
import { matchesListing, type Listing } from './search';
import { useRef, useState } from 'react';

export function DirectoryResults({
  pages,
  checkedAt,
}: {
  pages: Listing[];
  checkedAt: number;
}) {
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const matches = pages.filter((page) => matchesListing(page, query));
  return (
    <>
      <div className="col-span-full">
        <label htmlFor="directory-search" className="font-bold">
          Search featured NYC profiles
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="directory-search"
            ref={input}
            type="search"
            autoComplete="off"
            maxLength={100}
            placeholder="Name, @handle or keyword"
            className="min-h-12 min-w-0 flex-1 border-2 border-black bg-white px-3 text-base focus-visible:outline-4 focus-visible:outline-[#0049b8]"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              className="min-w-14 font-bold underline"
              onClick={() => {
                setQuery('');
                input.current?.focus();
              }}
            >
              Clear
            </button>
          )}
        </div>
        <p role="status" className="mt-2 text-sm">
          {matches.length === 0
            ? 'No featured profiles match. Try another name or keyword.'
            : ''}
        </p>
      </div>
      {matches.map((page) => (
        <FeaturedLink
          key={page.id}
          checkedAt={checkedAt}
          expiresAt={page.expiresAt}
          href={'/' + encodeURIComponent(page.slug)}
          className="border-2 border-black bg-white p-6 shadow-[4px_4px_0_black] [overflow-wrap:anywhere] hover:bg-yellow-50 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#0049b8]"
        >
          <span className="font-semibold text-[#0049b8]">@{page.slug}</span>
          <h2 className="mt-3 text-2xl font-bold">{page.headerTitle}</h2>
          <p className="mt-2">{page.headerDescription}</p>
        </FeaturedLink>
      ))}
    </>
  );
}
