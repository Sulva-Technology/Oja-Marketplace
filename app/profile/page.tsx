'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Bell, Download, KeyRound, LogOut, Monitor, Moon, ShieldCheck, Sun, Trash2, User } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { useAuth } from '@/components/AuthProvider';
import * as api from '@/lib/api';
import { initials, passwordOk, PASSWORD_HINT } from '@/lib/format';

const card = 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4';
const input = 'w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl py-2.5 px-3 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-primary';
const labelCls = 'block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1';
const btn = 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-bold text-xs px-4 py-2.5 rounded-xl disabled:opacity-50';
const ghost = 'border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-bold text-xs px-4 py-2.5 rounded-xl disabled:opacity-50';

type Msg = { ok: boolean; text: string } | null;
const Note = ({ m }: { m: Msg }) => (m ? <p role={m.ok ? 'status' : 'alert'} className={`text-xs font-semibold rounded-xl p-3 ${m.ok ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-400' : 'text-red-600 bg-red-50 dark:bg-red-950/30'}`}>{m.text}</p> : null);

function PersonalCard() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api.updateMe({ name: name.trim() || undefined, phone: phone.trim() || undefined });
      await refreshUser();
      setMsg({ ok: true, text: 'Profile updated.' });
    } catch (err) {
      setMsg({ ok: false, text: api.errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className={card}>
      <h2 className="font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2"><User className="w-4 h-4 text-primary" /> Personal info</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label htmlFor="pf-name" className={labelCls}>Full name</label><input id="pf-name" className={input} value={name} minLength={2} maxLength={100} onChange={(e) => setName(e.target.value)} /></div>
        <div><label htmlFor="pf-phone" className={labelCls}>Phone</label><input id="pf-phone" type="tel" className={input} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+234 801 234 5678" /></div>
        <div className="sm:col-span-2"><label htmlFor="pf-email" className={labelCls}>Email</label><input id="pf-email" className={`${input} opacity-60`} value={user?.email ?? ''} readOnly /></div>
      </div>
      <Note m={msg} />
      <button className={btn} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
}

function SecurityCard() {
  const { user, refreshUser, logout } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState<Msg>(null);
  const [setup, setSetup] = useState<{ secret: string; qrCodeDataUrl: string } | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordOk(next)) return setMsg({ ok: false, text: PASSWORD_HINT + '.' });
    setBusy(true);
    setMsg(null);
    try {
      await api.changePassword(current, next);
      setMsg({ ok: true, text: 'Password changed. Signing you out everywhere…' });
      setTimeout(() => void logout(), 1500);
    } catch (err) {
      setMsg({ ok: false, text: api.errorMessage(err) });
      setBusy(false);
    }
  }

  async function twoFactor(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setSetup(null);
      setCode('');
      await refreshUser();
      setMsg({ ok: true, text: ok });
    } catch (err) {
      setMsg({ ok: false, text: api.errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={card}>
      <h2 className="font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" /> Security</h2>

      <form onSubmit={changePw} className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <input type="password" autoComplete="current-password" required aria-label="Current password" placeholder="Current password" className={input} value={current} onChange={(e) => setCurrent(e.target.value)} />
          <input type="password" autoComplete="new-password" required aria-label="New password" placeholder="New password" className={input} value={next} onChange={(e) => setNext(e.target.value)} />
        </div>
        <button className={btn} disabled={busy || !current || !next}><KeyRound className="inline w-3.5 h-3.5 mr-1" /> Change password</button>
      </form>

      <div className="border-t border-zinc-100 dark:border-zinc-800 pt-4 space-y-3">
        <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">Two-factor authentication: <span className={user?.twoFactorEnabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-zinc-500 dark:text-zinc-400'}>{user?.twoFactorEnabled ? 'On' : 'Off'}</span></p>
        {!user?.twoFactorEnabled && !setup && <button className={ghost} disabled={busy} onClick={async () => { try { setSetup(await api.startTwoFactor()); } catch (err) { setMsg({ ok: false, text: api.errorMessage(err) }); } }}>Set up authenticator app</button>}
        {setup && (
          <div className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qrCodeDataUrl} alt="Scan with your authenticator app" className="w-40 h-40 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white" />
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 break-all">Or enter this key manually: <code>{setup.secret}</code></p>
            <div className="flex gap-2"><input inputMode="numeric" maxLength={6} aria-label="6-digit code" placeholder="6-digit code" className={`${input} max-w-[160px]`} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /><button className={btn} disabled={busy || code.length !== 6} onClick={() => twoFactor(() => api.confirmTwoFactor(code), 'Two-factor authentication is on.')}>Confirm</button></div>
          </div>
        )}
        {user?.twoFactorEnabled && (
          <div className="flex gap-2"><input inputMode="numeric" maxLength={6} aria-label="Current 6-digit code" placeholder="Current code" className={`${input} max-w-[160px]`} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /><button className={ghost} disabled={busy || code.length !== 6} onClick={() => twoFactor(() => api.disableTwoFactor(code), 'Two-factor authentication is off.')}>Turn off</button></div>
        )}
      </div>

      <div className="border-t border-zinc-100 dark:border-zinc-800 pt-4">
        <button className={ghost} onClick={async () => { await api.logoutEverywhere().catch(() => undefined); await logout(); }}><LogOut className="inline w-3.5 h-3.5 mr-1" /> Sign out of every device</button>
      </div>
      <Note m={msg} />
    </div>
  );
}

const EVENTS: [string, string][] = [
  ['booking_accepted', 'A worker accepts my booking'],
  ['work_delivered', 'A worker marks the job delivered'],
  ['job_application', 'Someone applies to my posted job'],
  ['dispute_resolved', 'A dispute is resolved'],
  ['refund_issued', 'A refund is issued'],
];

function NotificationsCard() {
  const { data, mutate } = useSWR('notif-prefs', api.getNotificationPreferences);
  const [msg, setMsg] = useState<Msg>(null);
  const on = (event: string) => data?.find((p) => p.channel === 'email' && p.eventType === event)?.enabled ?? true;

  async function toggle(event: string) {
    try {
      await api.setNotificationPreference(event, !on(event));
      await mutate();
      setMsg(null);
    } catch (err) {
      setMsg({ ok: false, text: api.errorMessage(err) });
    }
  }

  return (
    <div className={card}>
      <h2 className="font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2"><Bell className="w-4 h-4 text-primary" /> Email notifications</h2>
      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {EVENTS.map(([event, text]) => (
          <li key={event} className="flex items-center justify-between py-3 text-sm text-zinc-700 dark:text-zinc-300">
            <span id={`n-${event}`}>{text}</span>
            <input type="checkbox" role="switch" aria-labelledby={`n-${event}`} checked={on(event)} disabled={!data} onChange={() => toggle(event)} className="accent-primary w-5 h-5" />
          </li>
        ))}
      </ul>
      <Note m={msg} />
    </div>
  );
}

function AccountCard() {
  const { logout } = useAuth();
  const [msg, setMsg] = useState<Msg>(null);
  const [confirming, setConfirming] = useState<'deactivate' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);

  async function exportData() {
    try {
      const data = await api.exportMyData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `oja-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setMsg({ ok: false, text: api.errorMessage(err) });
    }
  }

  async function confirm() {
    setBusy(true);
    try {
      if (confirming === 'deactivate') await api.deactivateAccount();
      else await api.deleteAccount();
      await logout();
    } catch (err) {
      setMsg({ ok: false, text: api.errorMessage(err) });
      setConfirming(null);
      setBusy(false);
    }
  }

  return (
    <div className={card}>
      <h2 className="font-bold text-zinc-900 dark:text-zinc-50">Your data &amp; account</h2>
      <div className="flex flex-wrap gap-2">
        <button className={ghost} onClick={exportData}><Download className="inline w-3.5 h-3.5 mr-1" /> Download my data</button>
        <button className={ghost} onClick={() => setConfirming('deactivate')}>Deactivate account</button>
        <button className="border border-red-200 dark:border-red-900/50 text-red-600 font-bold text-xs px-4 py-2.5 rounded-xl" onClick={() => setConfirming('delete')}><Trash2 className="inline w-3.5 h-3.5 mr-1" /> Delete account</button>
      </div>
      <Note m={msg} />
      {confirming && (
        <div role="alertdialog" aria-label="Confirm" className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 p-4 space-y-3">
          <p className="text-sm text-red-700 dark:text-red-300">
            {confirming === 'deactivate'
              ? 'You will be signed out. Signing in again reactivates your account.'
              : 'This permanently erases your personal data and cannot be undone. Financial records are retained as the law requires. You cannot delete while you have active bookings.'}
          </p>
          <div className="flex gap-2">
            <button className="bg-red-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl disabled:opacity-50" disabled={busy} onClick={confirm}>{confirming === 'deactivate' ? 'Deactivate' : 'Delete forever'}</button>
            <button className={ghost} onClick={() => setConfirming(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 pb-28 md:pb-12 space-y-5">
      <div className="flex items-center gap-4">
        <div aria-hidden className="w-16 h-16 rounded-full bg-primary/15 text-primary font-black text-xl flex items-center justify-center">{initials(user?.name ?? user?.email)}</div>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 truncate">{user?.name ?? 'Your account'}</h1>
          <p className="text-sm text-zinc-500 truncate">{user?.email}</p>
        </div>
        <button onClick={() => void logout()} aria-label="Sign out" className="p-2.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl border border-red-100 dark:border-red-900/30"><LogOut className="w-5 h-5" /></button>
      </div>

      <PersonalCard />
      <SecurityCard />
      <NotificationsCard />

      <div className={card}>
        <h2 className="font-bold text-zinc-900 dark:text-zinc-50">Appearance</h2>
        <div className="grid grid-cols-3 gap-2">
          {([['light', Sun, 'Light'], ['dark', Moon, 'Dark'], ['system', Monitor, 'System']] as const).map(([v, Icon, label]) => (
            <button key={v} onClick={() => setTheme(v as never)} aria-pressed={theme === v} className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold border ${theme === v ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 border-transparent' : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'}`}><Icon className="w-4 h-4" /> {label}</button>
          ))}
        </div>
      </div>

      <AccountCard />
    </main>
  );
}
