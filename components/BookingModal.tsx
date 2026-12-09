'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Loader2, Lock, ShieldCheck, X } from 'lucide-react';
import * as api from '@/lib/api';
import type { Worker } from '@/lib/api';
import { naira } from '@/lib/format';

const field = 'w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl py-2.5 px-3 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-primary';
const label = 'block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1';

/** A local-time "YYYY-MM-DDTHH:mm" string for the datetime-local input. */
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/**
 * Requests a booking. No money moves here: the worker must accept first, then the buyer
 * pays into escrow from the Bookings page via the payment gateway's hosted checkout.
 */
export default function BookingModal({ worker, onClose }: { worker: Worker | null; onClose: () => void }) {
    return (
        <AnimatePresence>
            {worker && <BookingDialog key={worker.id} worker={worker} onClose={onClose} />}
        </AnimatePresence>
    );
}

function BookingDialog({ worker, onClose }: { worker: Worker; onClose: () => void }) {
    // eslint-disable-next-line react-hooks/purity -- earliest bookable time is captured once when the dialog opens
    const minDate = useMemo(() => localInput(new Date(Date.now() + 60 * 60 * 1000)), []);
    const [serviceId, setServiceId] = useState(worker.categories[0]?.id ?? '');
    const [when, setWhen] = useState('');
    const [price, setPrice] = useState(worker.pricing != null ? String(worker.pricing) : '');
    const [address, setAddress] = useState('');
    const [notes, setNotes] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState(false);

    const amount = Number(price);
    const valid = !!serviceId && !!when && Number.isFinite(amount) && amount >= 1;

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        if (!valid) return;
        setBusy(true);
        setError(null);
        try {
            await api.createBooking({
                workerId: worker.id,
                serviceId,
                scheduledDate: new Date(when).toISOString(),
                price: Math.round(amount * 100) / 100,
                address: address.trim() || undefined,
                notes: notes.trim() || undefined,
            });
            setDone(true);
        } catch (err) {
            setError(api.errorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
            <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={`Request a booking with ${worker.name}`}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 40, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-zinc-900 rounded-t-2xl sm:rounded-2xl w-full max-w-md max-h-[92vh] overflow-y-auto shadow-2xl border border-zinc-200 dark:border-zinc-800"
            >
                {done ? (
                    <div className="p-8 flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle2 className="w-9 h-9" />
                        </div>
                        <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-2">Request sent</h3>
                        <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-6">
                            {worker.name} has been notified. You will pay into escrow once they accept. Nothing has been charged yet.
                        </p>
                        <Link href="/bookings" onClick={onClose} className="w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 py-3 rounded-xl font-bold text-sm text-center">View my bookings</Link>
                        <button onClick={onClose} className="mt-3 text-xs font-semibold text-zinc-500 hover:underline">Close</button>
                    </div>
                ) : (
                    <form onSubmit={submit} className="p-6 space-y-4">
                        <div className="flex justify-between items-start">
                            <div>
                                <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Request {worker.name}</h2>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-1"><Lock className="w-3 h-3" /> Pay only after they accept</p>
                            </div>
                            <button type="button" onClick={onClose} aria-label="Close" className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"><X className="w-5 h-5" /></button>
                        </div>

                        {worker.categories.length === 0 ? (
                            <p role="alert" className="text-sm text-amber-700 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400 rounded-xl p-3">
                                {worker.name} has not listed a service yet, so they cannot be booked. You can message them instead.
                            </p>
                        ) : (
                            <>
                                <div>
                                    <label htmlFor="bk-service" className={label}>Service</label>
                                    <select id="bk-service" className={field} value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
                                        {worker.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="bk-when" className={label}>Date and time</label>
                                    <input id="bk-when" type="datetime-local" required min={minDate} className={field} value={when} onChange={(e) => setWhen(e.target.value)} />
                                </div>
                                <div>
                                    <label htmlFor="bk-price" className={label}>Your offer (₦)</label>
                                    <input id="bk-price" type="number" required min={1} step="0.01" inputMode="decimal" className={field} value={price} onChange={(e) => setPrice(e.target.value)} />
                                    {worker.pricing != null && <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">{worker.name} usually starts from {naira(worker.pricing)}. They can accept or decline your offer.</p>}
                                </div>
                                <div>
                                    <label htmlFor="bk-address" className={label}>Address (optional)</label>
                                    <input id="bk-address" maxLength={300} className={field} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Where should they come?" />
                                </div>
                                <div>
                                    <label htmlFor="bk-notes" className={label}>Notes (optional)</label>
                                    <textarea id="bk-notes" maxLength={1000} rows={3} className={field} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe the job" />
                                </div>

                                <div className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 p-3 rounded-xl flex gap-3 border border-emerald-100 dark:border-emerald-900/50">
                                    <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
                                    <p className="text-xs leading-relaxed">
                                        When {worker.name} accepts, you pay {valid ? naira(amount) : 'your offer'} into escrow. They are only paid after you confirm the job is done.
                                    </p>
                                </div>
                            </>
                        )}

                        {error && <p role="alert" className="text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/30 rounded-xl p-3">{error}</p>}

                        <button type="submit" disabled={busy || !valid || worker.categories.length === 0} className="w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 py-3.5 rounded-xl font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-100 disabled:opacity-50 flex items-center justify-center gap-2">
                            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Send booking request
                        </button>
                    </form>
                )}
            </motion.div>
        </motion.div>
    );
}
