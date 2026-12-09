'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import useSWR, { useSWRConfig } from 'swr';
import { AnimatePresence, motion } from 'motion/react';
import { Briefcase, CheckCircle2, Loader2, X } from 'lucide-react';
import * as api from '@/lib/api';

interface PostJobModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const field = 'w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl py-2.5 px-3 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-primary';
const label = 'block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1';
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export default function PostJobModal({ isOpen, onClose }: PostJobModalProps) {
  return <AnimatePresence>{isOpen && <JobDialog onClose={onClose} />}</AnimatePresence>;
}

function JobDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const categories = useSWR('categories', api.getCategories);
  // eslint-disable-next-line react-hooks/purity -- earliest bookable time is captured once when the modal opens
  const minDate = useMemo(() => localInput(new Date(Date.now() + 60 * 60 * 1000)), []);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [when, setWhen] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chosen = categoryId || categories.data?.[0]?.id || '';
  const valid = title.trim().length >= 5 && location.trim().length >= 2 && !!chosen;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      await api.createPostedJob({
        title: title.trim(),
        categoryId: chosen,
        location: location.trim(),
        budget: budget ? Number(budget) : undefined,
        scheduledDate: when ? new Date(when).toISOString() : undefined,
        description: description.trim() || undefined,
      });
      await mutate('posted-jobs');
      setDone(true);
    } catch (err) {
      setError(api.errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label="Post a job" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="bg-white dark:bg-zinc-900 rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl border border-zinc-200 dark:border-zinc-800">
        {done ? (
          <div className="p-8 flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-full flex items-center justify-center mb-4"><CheckCircle2 className="w-9 h-9" /></div>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-2">Job posted</h3>
            <p className="text-sm text-zinc-500 mb-6">Verified workers can now apply. We will email you when someone does.</p>
            <button onClick={() => { onClose(); router.push('/posted-jobs'); }} className="w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 py-3 rounded-xl font-bold text-sm">View my posted jobs</button>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-4">
            <div className="flex justify-between items-start">
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2"><Briefcase className="w-5 h-5 text-primary" /> Post a job</h2>
              <button type="button" onClick={onClose} aria-label="Close" className="text-zinc-500 dark:text-zinc-400"><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label htmlFor="pj-title" className={label}>Title</label>
              <input id="pj-title" required minLength={5} maxLength={120} className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Fix a leaking kitchen tap" />
            </div>
            <div>
              <label htmlFor="pj-cat" className={label}>Category</label>
              <select id="pj-cat" className={field} value={chosen} onChange={(e) => setCategoryId(e.target.value)} disabled={!categories.data}>
                {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pj-loc" className={label}>Location</label>
              <input id="pj-loc" required minLength={2} maxLength={200} className={field} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Area or address" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pj-budget" className={label}>Budget (₦)</label>
                <input id="pj-budget" type="number" min={1} step="0.01" className={field} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Optional" />
              </div>
              <div>
                <label htmlFor="pj-when" className={label}>When</label>
                <input id="pj-when" type="datetime-local" min={minDate} className={field} value={when} onChange={(e) => setWhen(e.target.value)} />
              </div>
            </div>
            <div>
              <label htmlFor="pj-desc" className={label}>Details</label>
              <textarea id="pj-desc" rows={3} maxLength={3000} className={field} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe what needs doing" />
            </div>
            {error && <p role="alert" className="text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/30 rounded-xl p-3">{error}</p>}
            <button type="submit" disabled={busy || !valid} className="w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 py-3.5 rounded-xl font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Post job
            </button>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
