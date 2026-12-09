'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import useSWR from 'swr';
import * as api from '@/lib/api';
import { initials } from '@/lib/format';
import { useAuth } from '@/components/AuthProvider';
import PostJobModal from '@/components/PostJobModal';
import {
  Search,
  Bell,
  LogOut,
} from 'lucide-react';

export const Navigation = React.memo(function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user } = useAuth();
  const [isPostJobOpen, setIsPostJobOpen] = useState(false);
  const [query, setQuery] = useState('');
  const conversations = useSWR('conversations', api.getConversations, { refreshInterval: 15_000 });
  const unread = (conversations.data ?? []).reduce((n, c) => n + c.unread, 0);

  return (
    <>
      {/* Desktop & Tablet Header */}
      <header className="hidden md:flex fixed top-0 w-full z-50 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border-b border-gray-100 dark:border-zinc-800 shadow-sm h-16 items-center px-6 lg:px-12 justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <span className="text-white font-bold text-lg leading-none">O</span>
            </div>
            <span className="text-xl font-bold text-surface-dark dark:text-zinc-50 hidden lg:block">Oja</span>
          </Link>
          <form
            role="search"
            onSubmit={(e) => { e.preventDefault(); router.push(`/search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`); }}
            className="relative hidden lg:flex items-center"
          >
            <div className="flex items-center bg-gray-50 dark:bg-zinc-950 border border-gray-200 dark:border-zinc-850 rounded-full h-11 px-4 shadow-sm w-[360px]">
              <Search className="w-5 h-5 text-gray-400" />
              <input
                type="search"
                aria-label="Search services"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What service do you need?"
                className="bg-transparent border-none outline-none text-sm w-full px-3 text-gray-700 dark:text-zinc-300 placeholder-gray-400"
              />
            </div>
          </form>
        </div>
        <nav className="flex items-center gap-6">
          <Link
            href="/"
            id="tour-buyer-home-desktop"
            className={`text-sm font-medium transition-colors ${pathname === '/'
              ? 'text-primary dark:text-teal-400 font-bold'
              : 'text-gray-600 dark:text-zinc-400 hover:text-primary dark:hover:text-teal-400'
              }`}
          >
            Home
          </Link>
          <Link
            href="/search"
            id="tour-buyer-search-desktop"
            className={`text-sm font-medium transition-colors ${pathname === '/search'
              ? 'text-primary dark:text-teal-400 font-bold'
              : 'text-gray-600 dark:text-zinc-400 hover:text-primary dark:hover:text-teal-400'
              }`}
          >
            Find Pros
          </Link>
          <Link
            href="/bookings"
            id="tour-buyer-bookings-desktop"
            className={`text-sm font-medium transition-colors ${pathname === '/bookings'
              ? 'text-primary dark:text-teal-400 font-bold'
              : 'text-gray-600 dark:text-zinc-400 hover:text-primary dark:hover:text-teal-400'
              }`}
          >
            Bookings
          </Link>
          <Link
            href="/posted-jobs"
            className={`text-sm font-medium transition-colors ${pathname === '/posted-jobs'
              ? 'text-primary dark:text-teal-400 font-bold'
              : 'text-gray-600 dark:text-zinc-400 hover:text-primary dark:hover:text-teal-400'
              }`}
          >
            Posted Jobs
          </Link>
          <Link
            href="/messages"
            id="tour-buyer-messages-desktop"
            className={`text-sm font-medium transition-colors ${pathname === '/messages'
              ? 'text-primary dark:text-teal-400 font-bold'
              : 'text-gray-600 dark:text-zinc-400 hover:text-primary dark:hover:text-teal-400'
              }`}
          >
            Messages
          </Link>
          <button
            id="tour-buyer-post-job-desktop"
            onClick={() => setIsPostJobOpen(true)}
            className="bg-accent hover:bg-orange-500 text-white px-5 py-2.5 rounded-full text-sm font-semibold transition-all shadow-sm hover:shadow active:scale-95"
          >
            Post a Job
          </button>
          <div className="flex items-center gap-4 border-l border-gray-200 dark:border-zinc-800 pl-6 ml-2">
            <Link href="/messages" aria-label={unread ? `Messages, ${unread} unread` : 'Messages'} className="text-gray-500 hover:text-primary dark:hover:text-teal-400 transition-colors relative">
              <Bell className="w-5 h-5" />
              {unread > 0 && <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 text-[10px] font-bold text-white bg-accent rounded-full flex items-center justify-center">{unread > 9 ? '9+' : unread}</span>}
            </Link>
            <Link
              href="/profile"
              id="tour-buyer-profile-desktop"
              className={`w-9 h-9 rounded-full bg-gray-200 overflow-hidden cursor-pointer border-2 transition-colors ${pathname === '/profile'
                ? 'border-primary dark:border-teal-400'
                : 'border-transparent hover:border-primary dark:hover:border-teal-400'
                }`}
              title={user?.name || 'Profile'}
            >
              <span className="w-full h-full flex items-center justify-center bg-primary/15 text-primary text-xs font-bold">{initials(user?.name ?? user?.email)}</span>
            </Link>
            <button
              onClick={() => logout()}
              className="text-gray-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 w-full z-50 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-gray-100 dark:border-zinc-800 h-16 flex items-center px-4 justify-between">
        <div className="w-8" />
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center">
            <span className="text-white font-bold text-sm leading-none">O</span>
          </div>
          <span className="text-lg font-bold text-surface-dark dark:text-zinc-50">Oja</span>
        </Link>
        <div className="w-8 flex justify-end">
          <Link href="/search" aria-label="Search"><Search className="w-5 h-5 text-gray-700 dark:text-zinc-350" /></Link>
        </div>
      </header>

      <PostJobModal isOpen={isPostJobOpen} onClose={() => setIsPostJobOpen(false)} />
    </>
  );
});
