'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import { AlertCircle, Calendar, CheckCircle2, Clock, Loader2, MessageSquare, ShieldCheck, Star, X } from 'lucide-react';
import * as api from '@/lib/api';
import type { Booking } from '@/lib/api';
import { formatDate, naira } from '@/lib/format';

type Dialog =
  | { kind: 'release'; booking: Booking }
  | { kind: 'dispute'; booking: Booking }
  | { kind: 'review'; booking: Booking }
  | { kind: 'cancel'; booking: Booking };

const ACTIVE: Booking['status'][] = ['pending', 'accepted', 'delivered', 'disputed'];

function statusLabel(b: Booking): { text: string; tone: string } {
  if (b.status === 'pending') return { text: 'Waiting for worker', tone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' };
  if (b.status === 'accepted' && b.escrowStatus === 'unpaid') return { text: 'Accepted — payment needed', tone: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400' };
  if (b.status === 'accepted') return { text: 'Paid — in escrow', tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' };
  if (b.status === 'delivered') return { text: 'Delivered — please confirm', tone: 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400' };
  if (b.status === 'completed') return { text: 'Completed', tone: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300' };
  if (b.status === 'disputed') return { text: 'Under review by Oja', tone: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400' };
  return { text: b.escrowStatus === 'refunded' ? 'Cancelled — refunded' : 'Cancelled', tone: 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400' };
}

function BookingsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { data, error, isLoading, mutate } = useSWR('buyer-bookings', api.getBuyerBookings, { refreshInterval: 20_000 });
  const [tab, setTab] = useState<'active' | 'past'>('active');
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [text, setText] = useState('');
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const verified = useRef(false);

  const say = (t: string, ok = true) => {
    setToast({ ok, text: t });
    setTimeout(() => setToast(null), 5000);
  };

  // Returning from the payment gateway: confirm the charge with the server (the webhook may not have landed yet).
  useEffect(() => {
    const reference = params.get('pay');
    if (!reference || verified.current) return;
    verified.current = true;
    api.verifyPayment(reference)
      .then((r) => {
        if (r.paymentStatus === 'success') say('Payment received. Your money is now held safely in escrow.');
        else if (r.paymentStatus === 'failed') say('The payment did not go through. You have not been charged — please try again.', false);
        else say('We are still confirming your payment. This page will update automatically.');
        void mutate();
      })
      .catch((e) => say(api.errorMessage(e), false))
      .finally(() => router.replace('/bookings'));
  }, [params, router, mutate]);

  const open = (d: Dialog) => { setDialog(d); setText(''); setRating(5); setDialogError(null); };

  async function run(key: string, fn: () => Promise<unknown>, success?: string) {
    setBusy(key);
    setDialogError(null);
    try {
      await fn();
      await mutate();
      setDialog(null);
      if (success) say(success);
    } catch (e) {
      setDialogError(api.errorMessage(e));
      if (!dialog) say(api.errorMessage(e), false);
    } finally {
      setBusy(null);
    }
  }

  async function pay(b: Booking) {
    setBusy(`pay-${b.id}`);
    try {
      const init = await api.initializePayment(b.id);
      window.location.assign(init.authorizationUrl);
    } catch (e) {
      say(api.errorMessage(e), false);
      setBusy(null);
    }
  }

  const bookings = data ?? [];
  const list = bookings.filter((b) => (tab === 'active' ? ACTIVE.includes(b.status) : !ACTIVE.includes(b.status)));

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 pb-28 md:pb-8">
      <h1 className="text-3xl font-black text-zinc-900 dark:text-zinc-50 mb-1">My bookings</h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6 flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-500" /> Payments are held in escrow until you confirm the work.</p>

      <div className="grid grid-cols-2 gap-2 bg-zinc-100 dark:bg-zinc-900 p-1.5 rounded-2xl mb-6" role="tablist">
        {(['active', 'past'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`py-2 rounded-xl text-sm font-bold capitalize ${tab === t ? 'bg-white dark:bg-zinc-800 shadow-sm text-zinc-900 dark:text-white' : 'text-zinc-600 dark:text-zinc-400'}`}>{t}</button>
        ))}
      </div>

      {toast && <p role="status" className={`mb-4 text-sm font-semibold rounded-xl p-3 ${toast.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400' : 'bg-red-50 text-red-600 dark:bg-red-950/30'}`}>{toast.text}</p>}

      {isLoading ? (
        <div className="py-16 flex justify-center text-zinc-500 dark:text-zinc-400" role="status"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : error ? (
        <div role="alert" className="py-12 text-center"><p className="text-sm text-zinc-500 mb-3">{api.errorMessage(error)}</p><button onClick={() => mutate()} className="text-sm font-bold text-primary">Try again</button></div>
      ) : list.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
          <Calendar className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
          <h2 className="font-bold text-lg text-zinc-900 dark:text-zinc-50 mb-1">{tab === 'active' ? 'No active bookings' : 'Nothing here yet'}</h2>
          {tab === 'active' && <Link href="/search" className="text-sm font-bold text-primary">Find a professional</Link>}
        </div>
      ) : (
        <ul className="space-y-4">
          {list.map((b) => {
            const s = statusLabel(b);
            const myReview = b.reviews.find((r) => r.reviewerRole === 'buyer');
            return (
              <li key={b.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-zinc-900 dark:text-zinc-50">{b.service.name}</h2>
                    <p className="text-sm text-zinc-500">with {b.worker.name ?? 'Oja worker'}</p>
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${s.tone}`}>{s.text}</span>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{formatDate(b.scheduledDate, true)}</span>
                  <span className="font-bold text-zinc-800 dark:text-zinc-200">{naira(b.price)}</span>
                  {b.address && <span>{b.address}</span>}
                </div>
                {b.notes && <p className="text-xs text-zinc-500 italic">“{b.notes}”</p>}
                {b.status === 'delivered' && <p className="text-xs text-purple-700 dark:text-purple-400 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> If you do nothing, payment is released to the worker 72 hours after delivery.</p>}

                <div className="flex flex-wrap gap-2 pt-1">
                  {b.status === 'accepted' && b.escrowStatus === 'unpaid' && (
                    <button disabled={busy === `pay-${b.id}`} onClick={() => pay(b)} className="bg-primary text-white font-bold text-xs px-4 py-2.5 rounded-xl disabled:opacity-50 flex items-center gap-1.5">
                      {busy === `pay-${b.id}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />} Pay {naira(b.price)} into escrow
                    </button>
                  )}
                  {b.status === 'delivered' && (
                    <button onClick={() => open({ kind: 'release', booking: b })} className="bg-emerald-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Confirm &amp; release payment</button>
                  )}
                  {(b.status === 'delivered' || (b.status === 'accepted' && b.escrowStatus === 'held')) && (
                    <button onClick={() => open({ kind: 'dispute', booking: b })} className="border border-red-200 dark:border-red-900/50 text-red-600 text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5"><AlertCircle className="w-3.5 h-3.5" /> Report a problem</button>
                  )}
                  {(b.status === 'pending' || (b.status === 'accepted' && b.escrowStatus === 'unpaid')) && (
                    <button onClick={() => open({ kind: 'cancel', booking: b })} className="border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 text-xs font-bold px-4 py-2.5 rounded-xl">Cancel</button>
                  )}
                  {b.status === 'completed' && !myReview && (
                    <button onClick={() => open({ kind: 'review', booking: b })} className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5"><Star className="w-3.5 h-3.5" /> Leave a review</button>
                  )}
                  {myReview && <span className="text-xs text-zinc-500 flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> You rated {myReview.rating}/5</span>}
                  <Link href={`/messages?to=${b.worker.id}`} className="border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5" /> Message</Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {dialog && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => !busy && setDialog(null)}>
          <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="bg-white dark:bg-zinc-900 rounded-t-2xl sm:rounded-2xl w-full max-w-md p-6 space-y-4 border border-zinc-200 dark:border-zinc-800">
            <div className="flex justify-between items-start">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                {dialog.kind === 'release' && 'Release payment?'}
                {dialog.kind === 'dispute' && 'Report a problem'}
                {dialog.kind === 'review' && `Review ${dialog.booking.worker.name ?? 'the worker'}`}
                {dialog.kind === 'cancel' && 'Cancel this booking?'}
              </h2>
              <button aria-label="Close" onClick={() => setDialog(null)} className="text-zinc-500 dark:text-zinc-400"><X className="w-5 h-5" /></button>
            </div>

            {dialog.kind === 'release' && <p className="text-sm text-zinc-600 dark:text-zinc-400">This pays {naira(dialog.booking.price)} to {dialog.booking.worker.name ?? 'the worker'} and cannot be undone. Only confirm if the work is finished to your satisfaction.</p>}
            {dialog.kind === 'cancel' && <p className="text-sm text-zinc-600 dark:text-zinc-400">{dialog.booking.status === 'pending' ? 'The worker has not accepted yet.' : 'You have not paid yet, so nothing is charged.'} The booking will be cancelled.</p>}
            {dialog.kind === 'dispute' && (
              <>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Your payment stays frozen in escrow while an Oja admin reviews both sides. Describe what went wrong.</p>
                <textarea aria-label="What went wrong" rows={4} minLength={10} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-primary" placeholder="At least 10 characters" />
              </>
            )}
            {dialog.kind === 'review' && (
              <>
                <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n === 1 ? '' : 's'}`} onClick={() => setRating(n)}><Star className={`w-7 h-7 ${n <= rating ? 'text-amber-400 fill-amber-400' : 'text-zinc-300'}`} /></button>
                  ))}
                </div>
                <textarea aria-label="Comment" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-primary" placeholder="How was it? (optional)" />
              </>
            )}

            {dialogError && <p role="alert" className="text-xs font-semibold text-red-600 bg-red-50 dark:bg-red-950/30 rounded-xl p-3">{dialogError}</p>}

            <div className="flex gap-2 justify-end">
              <button onClick={() => setDialog(null)} className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-sm font-semibold">Back</button>
              <button
                disabled={!!busy || (dialog.kind === 'dispute' && text.trim().length < 10)}
                onClick={() => {
                  const b = dialog.booking;
                  if (dialog.kind === 'release') void run('d', () => api.releaseEscrow(b.id), `Payment released to ${b.worker.name ?? 'the worker'}. Thank you!`);
                  if (dialog.kind === 'dispute') void run('d', () => api.openDispute(b.id, text.trim()), 'Dispute opened. Your payment is frozen while we review.');
                  if (dialog.kind === 'review') void run('d', () => api.reviewBooking(b.id, rating, text.trim() || undefined), 'Thanks for your review!');
                  if (dialog.kind === 'cancel') void run('d', () => api.updateBookingStatus(b.id, 'cancelled', 'Cancelled by buyer'), 'Booking cancelled.');
                }}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50 flex items-center gap-2 ${dialog.kind === 'dispute' || dialog.kind === 'cancel' ? 'bg-red-600' : 'bg-emerald-600'}`}
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {dialog.kind === 'release' ? 'Release payment' : dialog.kind === 'dispute' ? 'Open dispute' : dialog.kind === 'review' ? 'Submit review' : 'Cancel booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function BookingsPage() {
  return (
    <Suspense fallback={null}>
      <BookingsInner />
    </Suspense>
  );
}
