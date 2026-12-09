'use client';

import Link from 'next/link';
import { CheckCircle, MapPin, MessageCircle, Shield, Star } from 'lucide-react';
import type { Worker } from '@/lib/api';
import { initials, naira } from '@/lib/format';

export function WorkerCard({ worker, onBook }: { worker: Worker; onBook: (w: Worker) => void }) {
    return (
        <article className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all hover:-translate-y-0.5 group flex flex-col">
            <div className="p-5 pb-3 flex gap-4">
                <div aria-hidden className="w-16 h-16 rounded-2xl bg-primary/15 text-primary font-black text-xl flex items-center justify-center shrink-0 border-2 border-zinc-100 dark:border-zinc-800">
                    {initials(worker.name)}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-50 flex items-center gap-1 truncate">
                                {worker.name}
                                <CheckCircle className="w-4 h-4 text-primary shrink-0" aria-label="Identity verified" />
                            </h3>
                            <p className="text-xs font-semibold text-primary dark:text-teal-400 truncate">
                                {worker.categories.map((c) => c.name).join(' · ') || 'Service professional'}
                            </p>
                        </div>
                        {worker.pricing != null && (
                            <div className="text-right shrink-0">
                                <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">from</div>
                                <div className="font-black text-base text-zinc-900 dark:text-zinc-50">{naira(worker.pricing)}</div>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center gap-3 mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <div className="flex items-center gap-1 font-bold text-zinc-700 dark:text-zinc-300">
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            {worker.rating != null ? (
                                <>
                                    {worker.rating} <span className="text-zinc-500 dark:text-zinc-400 font-normal">({worker.reviewCount})</span>
                                </>
                            ) : (
                                <span className="font-medium text-zinc-500 dark:text-zinc-400">New</span>
                            )}
                        </div>
                        {worker.location && (
                            <div className="flex items-center gap-1 truncate">
                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{worker.location}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="px-5 pb-3 flex flex-wrap gap-1.5">
                {worker.completedJobs > 0 && (
                    <span className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[10px] rounded-md font-semibold">
                        {worker.completedJobs} job{worker.completedJobs === 1 ? '' : 's'} completed
                    </span>
                )}
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 text-[10px] rounded-md font-semibold flex items-center gap-0.5">
                    <Shield className="w-2.5 h-2.5" /> Escrow
                </span>
            </div>

            {(worker.bio || worker.skills) && (
                <p className="px-5 pb-4 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">{worker.bio || worker.skills}</p>
            )}

            <div className="px-5 pb-5 mt-auto flex gap-2">
                <button
                    onClick={() => onBook(worker)}
                    className="flex-1 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-bold py-3 rounded-xl hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-all text-sm flex items-center justify-center gap-2 active:scale-[0.98] shadow-sm"
                >
                    <Shield className="w-4 h-4" /> Request booking
                </button>
                <Link
                    href={`/messages?to=${worker.id}`}
                    aria-label={`Message ${worker.name}`}
                    className="px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center justify-center"
                >
                    <MessageCircle className="w-4 h-4" />
                </Link>
            </div>
        </article>
    );
}
