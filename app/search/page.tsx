'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import { Search, SlidersHorizontal } from 'lucide-react';
import * as api from '@/lib/api';
import type { Worker } from '@/lib/api';
import BookingModal from '@/components/BookingModal';
import { WorkerCard } from '@/components/WorkerCard';
import { WorkerCardSkeleton } from '@/components/WorkerCardSkeleton';

const SORTS = [
  ['rating', 'Top rated'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['newest', 'Newest'],
] as const;

function SearchInner() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get('q') ?? '';
  const categoryId = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'rating';
  const page = Math.max(1, Number(params.get('page') ?? 1) || 1);

  const [draft, setDraft] = useState(q);
  const [booking, setBooking] = useState<Worker | null>(null);

  const categories = useSWR('categories', api.getCategories);
  const workers = useSWR(['workers', q, categoryId, sort, page], () => api.getWorkers({ q: q || undefined, categoryId: categoryId || undefined, sort, page, limit: 12 }), { keepPreviousData: true });

  const update = (next: Record<string, string>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) (v ? sp.set(k, v) : sp.delete(k));
    if (!('page' in next)) sp.delete('page');
    router.replace(`/search?${sp.toString()}`);
  };

  const total = workers.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / (workers.data?.pageSize ?? 12)));

  return (
    <main className="max-w-5xl mx-auto px-4 py-6 pb-24 md:pb-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">Search local pros</h1>
        <p className="text-zinc-500 dark:text-zinc-400">Every professional here has had their identity document reviewed by Oja, and your payment stays in escrow until you approve the work.</p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); update({ q: draft.trim() }); }}
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-center"
      >
        <div className="relative w-full flex-1">
          <Search className="absolute left-4 top-3.5 w-5 h-5 text-zinc-500 dark:text-zinc-400" />
          <input type="search" aria-label="Search professionals" placeholder="Search by name, trade or keyword…" value={draft} onChange={(e) => setDraft(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl py-3 pl-12 pr-4 text-zinc-900 dark:text-zinc-50 outline-none focus:ring-2 focus:ring-primary text-sm placeholder-zinc-400" />
        </div>
        <div className="flex items-center gap-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2">
          <SlidersHorizontal className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
          <select aria-label="Sort results" value={sort} onChange={(e) => update({ sort: e.target.value })} className="bg-transparent border-none text-xs font-medium text-zinc-700 dark:text-zinc-300 outline-none cursor-pointer">
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <button type="submit" className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-bold py-3 px-6 rounded-xl text-sm">Search</button>
      </form>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-4 -mx-4 px-4 md:mx-0 md:px-0">
        {[{ id: '', name: 'All' }, ...(categories.data ?? [])].map((c) => (
          <button key={c.id || 'all'} onClick={() => update({ category: c.id })} className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-colors border ${categoryId === c.id ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-zinc-100 dark:border-zinc-100 dark:text-zinc-950' : 'bg-white border-zinc-200 text-zinc-600 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}>
            {c.name}
          </button>
        ))}
      </div>

      {workers.error ? (
        <div role="alert" className="py-16 text-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
          <p className="text-sm text-zinc-500 mb-3">{api.errorMessage(workers.error)}</p>
          <button onClick={() => workers.mutate()} className="text-sm font-bold text-primary">Try again</button>
        </div>
      ) : (
        <>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3" aria-live="polite">{workers.isLoading ? 'Searching…' : `${total} professional${total === 1 ? '' : 's'} found`}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workers.isLoading ? (
              [...Array(4)].map((_, i) => <WorkerCardSkeleton key={i} />)
            ) : workers.data && workers.data.items.length > 0 ? (
              workers.data.items.map((w) => <WorkerCard key={w.id} worker={w} onBook={setBooking} />)
            ) : (
              <div className="col-span-full py-16 text-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
                <Search className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
                <h3 className="font-bold text-lg text-zinc-900 dark:text-zinc-50 mb-1">No professionals found</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">Try a different category or search term. You can also post a job and let pros come to you.</p>
              </div>
            )}
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-6 text-sm">
              <button disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 disabled:opacity-40">Previous</button>
              <span className="text-zinc-500">Page {page} of {pages}</span>
              <button disabled={page >= pages} onClick={() => update({ page: String(page + 1) })} className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 disabled:opacity-40">Next</button>
            </div>
          )}
        </>
      )}

      <BookingModal worker={booking} onClose={() => setBooking(null)} />
    </main>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <SearchInner />
    </Suspense>
  );
}
