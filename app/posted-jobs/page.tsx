'use client';

import { useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { Briefcase, Calendar, CheckCircle2, Loader2, MapPin, Users, XCircle } from 'lucide-react';
import * as api from '@/lib/api';
import { formatDate, naira } from '@/lib/format';

const STATUS_TONE: Record<string, string> = {
  open: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400',
  assigned: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400',
  closed: 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400',
};

export default function PostedJobsPage() {
  const { data: jobs, error, isLoading, mutate } = useSWR('posted-jobs', api.getMyPostedJobs, { refreshInterval: 30_000 });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function act(id: string, fn: () => Promise<unknown>, ok: string) {
    setBusyId(id);
    setMessage(null);
    try {
      await fn();
      await mutate();
      setMessage({ ok: true, text: ok });
    } catch (e) {
      setMessage({ ok: false, text: api.errorMessage(e) });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 pb-28 md:pb-8">
      <h1 className="text-3xl font-black text-zinc-900 dark:text-zinc-50 mb-1">Posted jobs</h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">Review who applied. Accepting an application creates the booking — you then pay into escrow from <Link href="/bookings" className="text-primary font-semibold">My bookings</Link>.</p>

      {message && <p role="status" className={`mb-4 text-sm font-semibold rounded-xl p-3 ${message.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30' : 'bg-red-50 text-red-600 dark:bg-red-950/30'}`}>{message.text}</p>}

      {isLoading ? (
        <div className="py-16 flex justify-center text-zinc-500 dark:text-zinc-400" role="status"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : error ? (
        <div role="alert" className="py-12 text-center"><p className="text-sm text-zinc-500 mb-3">{api.errorMessage(error)}</p><button onClick={() => mutate()} className="text-sm font-bold text-primary">Try again</button></div>
      ) : !jobs || jobs.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
          <Briefcase className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
          <h2 className="font-bold text-lg text-zinc-900 dark:text-zinc-50 mb-1">No jobs posted yet</h2>
          <p className="text-sm text-zinc-500">Use “Post a job” in the menu to let verified workers come to you.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {jobs.map((job) => (
            <li key={job.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold text-zinc-900 dark:text-zinc-50">{job.title}</h2>
                  <p className="text-xs text-primary font-semibold">{job.category}</p>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full capitalize ${STATUS_TONE[job.status]}`}>{job.status}</span>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{job.location}</span>
                {job.budget != null && <span className="font-bold text-zinc-800 dark:text-zinc-200">{naira(job.budget)}</span>}
                {job.scheduledDate && <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{formatDate(job.scheduledDate, true)}</span>}
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{job.applications.length} applicant{job.applications.length === 1 ? '' : 's'}</span>
              </div>
              {job.description && <p className="text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">{job.description}</p>}

              {job.applications.length > 0 && (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800 border border-zinc-100 dark:border-zinc-800 rounded-xl">
                  {job.applications.map((a) => (
                    <li key={a.id} className="p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <Link href={`/messages?to=${a.workerId}`} className="font-bold text-sm text-zinc-900 dark:text-zinc-50 hover:underline">{a.workerName}</Link>
                          {a.proposedBudget != null && <span className="ml-2 text-xs font-bold text-primary">{naira(a.proposedBudget)}</span>}
                        </div>
                        <span className="text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">{a.status}</span>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">{a.message}</p>
                      {job.status === 'open' && a.status === 'pending' && (
                        <div className="flex gap-2">
                          <button disabled={busyId === a.id} onClick={() => act(a.id, () => api.updateJobApplicationStatus(job.id, a.id, 'accepted'), `Accepted ${a.workerName}. Pay into escrow from My bookings to lock it in.`)} className="bg-emerald-600 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1 disabled:opacity-50"><CheckCircle2 className="w-3.5 h-3.5" /> Accept</button>
                          <button disabled={busyId === a.id} onClick={() => act(a.id, () => api.updateJobApplicationStatus(job.id, a.id, 'rejected'), 'Application declined.')} className="border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1 disabled:opacity-50"><XCircle className="w-3.5 h-3.5" /> Decline</button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex gap-2">
                {job.booking && <Link href="/bookings" className="text-xs font-bold text-primary">Go to booking →</Link>}
                {job.status === 'open' && <button disabled={busyId === job.id} onClick={() => act(job.id, () => api.closeJob(job.id), 'Job closed.')} className="text-xs font-bold text-zinc-500 hover:underline disabled:opacity-50">Close job</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
