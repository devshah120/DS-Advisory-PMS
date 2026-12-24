'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { GLOSSARY } from '@/lib/site/glossary';

/** All terms are in the page; typing narrows them. */
export function Glossary() {
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const found = GLOSSARY.filter((g) => !needle || g.term.toLowerCase().includes(needle) || g.body.toLowerCase().includes(needle));
  return (
    <div>
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input type="search" aria-label="Search the glossary" placeholder="Search for a term" value={q} onChange={(e) => setQ(e.target.value)} className="h-14 w-full rounded-xl border border-line-strong bg-white pl-12 pr-4 text-base text-deep-900 placeholder:text-muted focus:border-azure focus:outline-none focus:ring-4 focus:ring-azure/15" />
      </div>
      <p className="sr-only" role="status">{needle ? `${found.length} ${found.length === 1 ? 'term' : 'terms'} found` : ''}</p>
      {found.length ? (
        <dl className="mt-10 gap-x-14 md:columns-2">
          {found.map((g) => (
            <div key={g.term} className="break-inside-avoid border-t border-deep-900/20 py-6">
              <dt className="text-xl font-bold tracking-[-0.03em] text-deep-900">{g.term}</dt>
              <dd className="mt-2 leading-[1.65] text-copy">{g.body}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-10 border-t border-deep-900/20 pt-6 text-lg text-copy">Nothing here matches “{q.trim()}”. Try a shorter word.</p>
      )}
    </div>
  );
}
