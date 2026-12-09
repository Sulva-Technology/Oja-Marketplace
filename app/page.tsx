'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import { ArrowRight, CheckCircle, Search, Shield, Sparkles } from 'lucide-react';
import * as api from '@/lib/api';
import type { Worker } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import BookingModal from '@/components/BookingModal';
import { WorkerCard } from '@/components/WorkerCard';
import { WorkerCardSkeleton } from '@/components/WorkerCardSkeleton';

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [booking, setBooking] = useState<Worker | null>(null);

  const categories = useSWR('categories', api.getCategories);
  const workers = useSWR('home-workers', () => api.getWorkers({ sort: 'rating', limit: 6 }));

  const goSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
  };

  const total = workers.data?.total;

  return (
    <main className="min-h-screen bg-zinc-50 dark:bg-zinc-950 pb-28 md:pb-8">
      <div className="bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 relative z-10">
          <div className="space-y-3 max-w-2xl">
            <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 border border-primary/30">
              <Shield className="w-3 h-3" /> Escrow protected marketplace
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
              {user?.name ? `Hi ${user.name.split(' ')[0]}, find` : 'Find'} trusted local <span className="text-primary">professionals</span>
            </h1>
            <p className="text-zinc-500 dark:text-zinc-400 text-sm sm:text-base max-w-lg">
              Book verified workers and pay into escrow. Your money is released only when you confirm the job is done.
            </p>
            {total != null && total > 0 && <p className="text-zinc-300 text-xs font-semibold">{total} verified professional{total === 1 ? '' : 's'} ready to work</p>}
          </div>

          <form onSubmit={goSearch} className="mt-8 bg-white dark:bg-zinc-800 rounded-2xl p-2 shadow-2xl flex flex-col sm:flex-row gap-2 max-w-3xl">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500 dark:text-zinc-400" />
              <input type="search" aria-label="What service do you need?" placeholder="What service do you need?" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl py-3.5 pl-12 pr-4 text-sm text-zinc-900 dark:text-zinc-50 outline-none focus:ring-2 focus:ring-primary placeholder-zinc-400" />
            </div>
            <button type="submit" className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-bold py-3.5 px-8 rounded-xl text-sm hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors flex items-center justify-center gap-2 shrink-0 shadow-sm">
              <Search className="w-4 h-4" /> Search pros
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-zinc-900 dark:text-zinc-50">Browse by category</h2>
            <Link href="/search" className="text-xs font-bold text-primary dark:text-teal-400 flex items-center gap-1 hover:underline">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {(categories.data ?? []).map((cat) => (
              <Link key={cat.id} href={`/search?category=${cat.id}`} className="flex flex-col items-center gap-1.5 p-3 sm:p-4 rounded-2xl border text-center bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-primary transition-all">
                {cat.icon && <span className="text-xl sm:text-2xl" aria-hidden>{cat.icon}</span>}
                <span className="text-xs font-bold leading-tight">{cat.name}</span>
              </Link>
            ))}
            {categories.isLoading && [...Array(5)].map((_, i) => <div key={i} className="h-20 rounded-2xl bg-zinc-200/60 dark:bg-zinc-800/60 animate-pulse" />)}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-zinc-900 dark:text-zinc-50">Top rated professionals</h2>
            <Link href="/search" className="text-xs font-bold text-primary dark:text-teal-400 flex items-center gap-1 hover:underline">See everyone <ArrowRight className="w-3 h-3" /></Link>
          </div>
          {workers.error ? (
            <div role="alert" className="py-12 text-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
              <p className="text-sm text-zinc-500 mb-3">{api.errorMessage(workers.error)}</p>
              <button onClick={() => workers.mutate()} className="text-sm font-bold text-primary">Try again</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {workers.isLoading ? (
                [...Array(3)].map((_, i) => <WorkerCardSkeleton key={i} />)
              ) : workers.data && workers.data.items.length > 0 ? (
                workers.data.items.map((w) => <WorkerCard key={w.id} worker={w} onBook={setBooking} />)
              ) : (
                <div className="col-span-full py-16 text-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
                  <Search className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
                  <h3 className="font-bold text-lg text-zinc-900 dark:text-zinc-50 mb-1">No professionals yet</h3>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">Verified workers will appear here as they join. You can post a job in the meantime.</p>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            {[
              [Shield, 'Escrow protected', 'Your payment is held securely and only released to the worker when you confirm the job is complete.', 'emerald'],
              [CheckCircle, 'Identity reviewed', 'Workers appear here only after Oja has reviewed their identity document.', 'blue'],
              [Sparkles, 'Dispute support', 'If something goes wrong, open a dispute before funds auto-release and our team will rule on it.', 'amber'],
            ].map(([Icon, title, text, tone]) => {
              const I = Icon as typeof Shield;
              return (
                <div key={title as string} className="flex flex-col items-center gap-2">
                  <div className={`w-12 h-12 rounded-2xl bg-${tone}-50 dark:bg-${tone}-950/20 text-${tone}-600 dark:text-${tone}-400 flex items-center justify-center`}><I className="w-6 h-6" /></div>
                  <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-50">{title as string}</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{text as string}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <BookingModal worker={booking} onClose={() => setBooking(null)} />
    </main>
  );
}
