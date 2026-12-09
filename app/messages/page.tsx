'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import { ArrowLeft, Flag, Loader2, MessageSquare, Send, ShieldAlert } from 'lucide-react';
import * as api from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { initials } from '@/lib/format';

const time = (iso: string) => new Date(iso).toLocaleString('en-NG', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' });

function Thread({ otherId, name, onBack }: { otherId: string; name: string; onBack: () => void }) {
  const { user } = useAuth();
  const { data, error, mutate } = useSWR(['messages', otherId], () => api.getMessages(otherId), { refreshInterval: 4_000 });
  const conversations = useSWR('conversations', api.getConversations);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const unread = data?.filter((m) => m.receiverId === user?.id && !m.readAt).length ?? 0;

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [data?.length]);

  useEffect(() => {
    if (unread > 0) void api.markConversationRead(otherId).then(() => conversations.mutate());
  }, [unread, otherId, conversations]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setSending(true);
    setSendError(null);
    try {
      await api.sendMessage(otherId, content);
      setDraft('');
      await mutate();
      void conversations.mutate();
    } catch (err) {
      setSendError(api.errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function report(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.reportUser(otherId, reason.trim(), 'chat');
      setReporting(false);
      setReason('');
      setNote('Thanks — our team will review this conversation.');
    } catch (err) {
      setNote(api.errorMessage(err));
    }
  }

  return (
    <section className="flex flex-col h-full bg-white dark:bg-zinc-900 md:rounded-2xl md:border border-zinc-200 dark:border-zinc-800 overflow-hidden">
      <header className="flex items-center gap-3 p-4 border-b border-zinc-100 dark:border-zinc-800">
        <button onClick={onBack} aria-label="Back to conversations" className="md:hidden text-zinc-500"><ArrowLeft className="w-5 h-5" /></button>
        <div aria-hidden className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center">{initials(name)}</div>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-zinc-900 dark:text-zinc-50 truncate">{name}</h2>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1"><ShieldAlert className="w-3 h-3" /> Keep payments inside Oja so escrow protects you</p>
        </div>
        <button onClick={() => setReporting((v) => !v)} className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-red-500 flex items-center gap-1"><Flag className="w-3.5 h-3.5" /> Report</button>
      </header>
      {reporting && (
        <form onSubmit={report} className="p-3 border-b border-zinc-100 dark:border-zinc-800 flex gap-2">
          <input required minLength={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What is the problem?" aria-label="Reason for report" className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 text-sm" />
          <button className="bg-red-600 text-white text-xs font-bold px-3 rounded-xl">Send report</button>
        </form>
      )}
      {note && <p role="status" className="px-4 py-2 text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20">{note}</p>}

      <div className="flex-1 overflow-y-auto p-4 space-y-3" aria-live="polite">
        {!data && !error && <div className="flex justify-center py-10 text-zinc-500 dark:text-zinc-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
        {error && <p role="alert" className="text-sm text-red-500 text-center">{api.errorMessage(error)}</p>}
        {data?.length === 0 && <p className="text-center text-sm text-zinc-500 dark:text-zinc-400 py-10">Say hello to {name}. Describe what you need and when.</p>}
        {data?.map((m) => {
          const mine = m.senderId === user?.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap break-words ${mine ? 'bg-primary text-white rounded-br-sm' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-bl-sm'}`}>
                {m.content}
                <div className={`text-[10px] mt-1 ${mine ? 'text-white/70' : 'text-zinc-500 dark:text-zinc-400'}`}>{time(m.timestamp)}</div>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <form onSubmit={send} className="p-3 border-t border-zinc-100 dark:border-zinc-800 flex gap-2">
        <input value={draft} maxLength={2000} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message…" aria-label="Message" className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary" />
        <button type="submit" disabled={sending || !draft.trim()} aria-label="Send" className="bg-primary text-white rounded-xl px-4 disabled:opacity-50"><Send className="w-4 h-4" /></button>
      </form>
      {sendError && <p role="alert" className="px-4 pb-3 text-xs text-red-500">{sendError}</p>}
    </section>
  );
}

function MessagesInner() {
  const router = useRouter();
  const params = useSearchParams();
  const to = params.get('to');
  const conversations = useSWR('conversations', api.getConversations, { refreshInterval: 8_000 });
  // A deep link (?to=) can point at someone we have not written to yet, so look up their public name.
  const target = useSWR(to ? ['worker-name', to] : null, () => api.getWorker(to!).then((w) => w.name).catch(() => 'Oja worker'));

  const known = conversations.data?.find((c) => c.userId === to);
  const activeName = known?.name ?? target.data ?? 'Loading…';

  return (
    <main className="max-w-5xl mx-auto md:px-4 md:py-6 h-[calc(100vh-4rem)] md:h-[calc(100vh-6rem)] pb-16 md:pb-0">
      <div className="grid md:grid-cols-[320px_1fr] gap-4 h-full">
        <aside className={`${to ? 'hidden md:flex' : 'flex'} flex-col bg-white dark:bg-zinc-900 md:rounded-2xl md:border border-zinc-200 dark:border-zinc-800 overflow-hidden`}>
          <h1 className="p-4 text-xl font-black text-zinc-900 dark:text-zinc-50 border-b border-zinc-100 dark:border-zinc-800">Messages</h1>
          <div className="flex-1 overflow-y-auto">
            {conversations.isLoading && <div className="flex justify-center py-10 text-zinc-500 dark:text-zinc-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
            {conversations.error && <p role="alert" className="p-4 text-sm text-red-500">{api.errorMessage(conversations.error)}</p>}
            {conversations.data?.length === 0 && (
              <div className="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400"><MessageSquare className="w-10 h-10 mx-auto mb-3 text-zinc-300" />No conversations yet. Message a professional from their card.</div>
            )}
            {conversations.data?.map((c) => (
              <button key={c.userId} onClick={() => router.replace(`/messages?to=${c.userId}`)} className={`w-full text-left flex gap-3 p-4 border-b border-zinc-50 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${c.userId === to ? 'bg-zinc-50 dark:bg-zinc-800/50' : ''}`}>
                <div aria-hidden className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center shrink-0">{initials(c.name)}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2">
                    <span className="font-bold text-sm text-zinc-900 dark:text-zinc-50 truncate">{c.name}</span>
                    {c.unread > 0 && <span className="bg-primary text-white text-[10px] font-bold rounded-full px-1.5 py-0.5">{c.unread}</span>}
                  </div>
                  <p className="text-xs text-zinc-500 truncate">{c.lastMessage}</p>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {to ? (
          <Thread key={to} otherId={to} name={activeName} onBack={() => router.replace('/messages')} />
        ) : (
          <div className="hidden md:flex items-center justify-center bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-500 dark:text-zinc-400">Select a conversation</div>
        )}
      </div>
    </main>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <MessagesInner />
    </Suspense>
  );
}
