'use client';

import { X } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';
import { Link, useRouter } from 'waku';
import { INTERACTIONS, type InteractionId, ROUTE_LINKS } from '../scene/interactions';

interface TerminalOverlayProps {
  section: Extract<InteractionId, 'works' | 'about' | 'books' | 'uses'>;
  children: ReactNode;
}

export function TerminalOverlay({ section, children }: TerminalOverlayProps) {
  const router = useRouter();
  const meta = INTERACTIONS[section];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        router.push('/');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-start bg-[#040711]/35 p-3 pt-16 pb-16 backdrop-blur-[2px] sm:items-center sm:p-6 lg:p-10"
      onClick={() => router.push('/')}
      role="dialog"
      aria-modal="true"
      aria-label={meta.label}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-700/70 bg-[#070b18]/90 shadow-[0_24px_80px_rgba(0,0,0,0.72)] backdrop-blur-xl"
      >
        {/* Terminal chrome header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-900/75 px-4 py-2.5">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => router.push('/')}
                aria-label="Close panel"
                className="h-3 w-3 rounded-full bg-rose-500/85 transition hover:bg-rose-400"
              />
              <span className="h-3 w-3 rounded-full bg-amber-400/75" />
              <span className="h-3 w-3 rounded-full bg-emerald-400/75" />
            </div>
            <p className="truncate font-mono text-xs text-slate-300">
              <span className="text-slate-500">renan@arch:~$</span>{' '}
              <span style={{ color: meta.accent }}>{meta.command}</span>
            </p>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/70 bg-slate-900/80 px-2 py-1 font-mono text-[11px] text-slate-400 transition hover:border-slate-500 hover:text-white"
          >
            <span>esc</span>
            <X className="h-3 w-3" />
          </Link>
        </div>

        {/* Route switcher tabs */}
        <div className="flex items-center gap-1 border-b border-slate-800/70 bg-[#060914]/60 px-4 py-1.5 font-mono text-[11px]">
          {ROUTE_LINKS.map((tab) => {
            const active = tab.id === section;
            return (
              <Link
                key={tab.id}
                to={tab.href}
                className={`rounded px-2 py-0.5 transition ${
                  active
                    ? 'bg-slate-800 text-amber-200'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                {tab.label}.mdx
              </Link>
            );
          })}
        </div>

        {/* Scrollable MDX content body */}
        <div className="terminal-scroll overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <article className="mdx-prose">{children}</article>
        </div>
      </section>
    </div>
  );
}
