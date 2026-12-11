'use client';

import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { useRouter } from 'waku';
import { INTERACTIONS, type InteractionId } from '../scene/interactions';
import { type ScreenPoint, useStage } from '../scene/StageContext';

function TypedTitle({ id, text }: { id: string; text: string }) {
  const [length, setLength] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    if (mq.matches) {
      setLength(text.length);
      return;
    }

    const startTime = performance.now();
    const delayMs = 200;
    const msPerChar = 45;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime - delayMs;
      const next = elapsed <= 0 ? 0 : Math.min(text.length, Math.floor(elapsed / msPerChar) + 1);
      setLength(next);
      if (next < text.length) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text]);

  const shownLength = reducedMotion ? text.length : length;

  return (
    <span id={id} className="min-w-0 flex-1 truncate">
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.slice(0, shownLength)}
        <span className="pixel-blink ml-0.5 inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-campfire" />
      </span>
    </span>
  );
}

function useMoreBelow(scrollRef: React.RefObject<HTMLDivElement | null>): boolean {
  const [more, setMore] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 12);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, [scrollRef]);

  return more;
}

interface TerminalOverlayProps {
  section: Extract<InteractionId, 'works' | 'about' | 'books' | 'uses'>;
  titleOverride?: string;
  children: ReactNode;
}

/**
 * Exact craftz.dog terminal panel: centered pixel-box <dialog>, DotGothic16 typewriter
 * title bar, border-b-4 border-night-sky divider, Nunito text-lg content, and blinking ▼.
 */
export function TerminalOverlay({ section, titleOverride, children }: TerminalOverlayProps) {
  const router = useRouter();
  const { panelOriginRef } = useStage();
  const meta = INTERACTIONS[section];
  const titleText = titleOverride ?? meta.panelTitle;

  const [origin] = useState<ScreenPoint | null>(() => {
    const saved = panelOriginRef.current;
    if (saved && saved.path === meta.href) {
      return saved.point;
    }
    return null;
  });

  const dialogRef = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isClosing, setIsClosing] = useState(false);
  const titleId = useId();
  const isMoreBelow = useMoreBelow(contentRef);

  useEffect(() => {
    panelOriginRef.current = null;
  }, [panelOriginRef]);

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
  }, [section]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      contentRef.current?.focus();
    }
  }, []);

  const close = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || isClosing) return;
    setIsClosing(true);
    dialog.setAttribute('data-closing', '');

    const finish = () => {
      if (dialog.open) dialog.close();
      router.push('/');
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(finish, reduced ? 150 : 170);
  }, [isClosing, router]);

  const onCancel = (e: SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    close();
  };

  const onBackdropClick = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) {
      close();
    }
  };

  const originStyle: CSSProperties | undefined = origin
    ? ({
        '--panel-origin-x': `${origin.x}px`,
        '--panel-origin-y': `${origin.y}px`,
      } as CSSProperties)
    : undefined;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      data-panel
      style={originStyle}
      onCancel={onCancel}
      onClick={onBackdropClick}
      className="terminal-panel fixed inset-0 z-30 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-stone-100 open:flex open:items-center open:justify-center sm:p-8"
    >
      <div className="pixel-box relative flex h-full w-full flex-col sm:h-[min(100%,48rem)] sm:max-w-3xl lg:h-[min(100%,60rem)] lg:max-w-5xl">
        <div className="flex shrink-0 items-center gap-3 border-b-4 border-night-sky px-5 py-3 font-pixel text-campfire">
          <TypedTitle key={titleText} id={titleId} text={titleText} />
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="-mr-1 grid size-8 shrink-0 place-items-center font-pixel text-xl leading-none outline-none hover:bg-campfire hover:text-night-sky focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campfire"
          >
            ×
          </button>
        </div>

        <div
          ref={contentRef}
          tabIndex={-1}
          className="terminal-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-12 text-lg outline-none sm:px-10"
        >
          <div>{children}</div>
        </div>

        {isMoreBelow && (
          <span
            aria-hidden
            className="more-below-marker pixel-blink pointer-events-none absolute right-4 bottom-2 font-pixel leading-none text-campfire"
          >
            ▼
          </span>
        )}
      </div>
    </dialog>
  );
}
