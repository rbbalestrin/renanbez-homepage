'use client';

import { ArrowUpRight, Coffee, Sparkles, Terminal } from 'lucide-react';
import { Link, useRouter } from 'waku';
import {
  INTERACTIONS,
  type InteractionId,
  ROUTE_LINKS,
  SOCIAL_LINKS,
  interactionFromPathname,
} from '../scene/interactions';
import { useStage } from '../scene/StageContext';

export function StageHud() {
  const router = useRouter();
  const {
    hoveredId,
    setHoveredId,
    touchPreviewId,
    setTouchPreviewId,
    activeEggPreview,
    triggerCoffeeEgg,
    triggerPokemonEgg,
  } = useStage();

  const currentRouteId = interactionFromPathname(router.path);
  const activeTargetId: InteractionId | null =
    hoveredId ?? touchPreviewId ?? activeEggPreview;
  const activeTarget = activeTargetId ? INTERACTIONS[activeTargetId] : null;

  const handleTouchConfirm = () => {
    if (!touchPreviewId) return;
    const target = INTERACTIONS[touchPreviewId];
    setTouchPreviewId(null);
    if (target.kind === 'route' && target.href) {
      router.push(target.href as '/works' | '/about' | '/books' | '/uses');
    } else if (target.kind === 'external' && target.href) {
      window.open(target.href, '_blank', 'noopener,noreferrer');
    } else if (target.id === 'pokemon') {
      triggerPokemonEgg();
    } else if (target.id === 'coffee') {
      triggerCoffeeEgg();
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3">
        <Link
          to="/"
          onClick={() => setTouchPreviewId(null)}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-slate-700/60 bg-[#070b18]/75 px-3 py-1.5 font-mono text-xs text-slate-200 backdrop-blur-md transition hover:border-amber-400/50 hover:text-white"
        >
          <Terminal className="h-3.5 w-3.5 text-amber-400" />
          <span className="font-semibold tracking-tight">renanbez.com</span>
          <span className="inline-block h-2 w-1.5 animate-pulse bg-amber-400/90" />
        </Link>

        <nav
          aria-label="Primary sections"
          className="pointer-events-auto flex items-center gap-1 rounded-lg border border-slate-700/60 bg-[#070b18]/75 p-1 font-mono text-xs backdrop-blur-md"
        >
          {ROUTE_LINKS.map((item) => {
            const isActive = currentRouteId === item.id;
            return (
              <Link
                key={item.id}
                to={item.href}
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => setTouchPreviewId(null)}
                className={`rounded-md px-2.5 py-1 transition ${
                  isActive
                    ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                /{item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Bottom Bar */}
      <footer className="flex flex-col-reverse items-start justify-between gap-3 sm:flex-row sm:items-end">
        {/* Live hovered / tapped object readout */}
        <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-lg border border-slate-700/60 bg-[#070b18]/80 px-3 py-2 font-mono text-xs text-slate-300 backdrop-blur-md">
          {activeTarget ? (
            <>
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: activeTarget.accent }}
              />
              <span className="truncate text-slate-400">{activeTarget.objectLabel}</span>
              <span className="text-slate-600">→</span>
              <span className="truncate font-semibold text-slate-100">
                {activeTarget.label}
              </span>
              {touchPreviewId === activeTarget.id && (
                <button
                  type="button"
                  onClick={handleTouchConfirm}
                  className="ml-1 rounded bg-amber-400/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-400/30"
                >
                  Open
                </button>
              )}
            </>
          ) : (
            <span className="flex items-center gap-2 text-slate-400">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400/80" />
              <span className="hidden sm:inline">
                Hover objects to preview on the 45&quot; display · Click to open
              </span>
              <span className="sm:hidden">Tap objects to preview on the monitor</span>
            </span>
          )}
        </div>

        {/* External links + quick easter egg status */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-700/60 bg-[#070b18]/75 px-2.5 py-1.5 font-mono text-xs backdrop-blur-md">
          {SOCIAL_LINKS.map((link) => {
            const hoverKey: InteractionId | null =
              link.label === 'Substack'
                ? 'substack'
                : link.label === 'Letterboxd'
                  ? 'letterboxd'
                  : null;
            return (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                onMouseEnter={() => hoverKey && setHoveredId(hoverKey)}
                onMouseLeave={() => hoverKey && setHoveredId(null)}
                className="inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-slate-300 transition hover:bg-slate-800/80 hover:text-white"
              >
                {link.label}
                <ArrowUpRight className="h-3 w-3 opacity-60" />
              </a>
            );
          })}
          <button
            type="button"
            onClick={triggerCoffeeEgg}
            onMouseEnter={() => setHoveredId('coffee')}
            onMouseLeave={() => setHoveredId(null)}
            title="Pour fresh coffee"
            className="inline-flex items-center rounded p-1 text-amber-300/80 transition hover:bg-slate-800/80 hover:text-amber-200"
          >
            <Coffee className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
}
