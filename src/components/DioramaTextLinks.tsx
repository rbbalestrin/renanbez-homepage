'use client';

import { Link } from 'waku';
import { ALL_INTERACTIONS, type InteractionTarget } from '../scene/interactions';
import { useStage } from '../scene/StageContext';

const LINK_CLASS =
  'block rounded px-2.5 py-1 text-sm text-stone-100 outline-none hover:bg-stone-50/10 focus-visible:bg-stone-50/15 focus-visible:ring-2 focus-visible:ring-campfire';

function AccessibleLink({ item }: { item: InteractionTarget }) {
  const { setHoveredId } = useStage();
  const onFocus = () => setHoveredId(item.id);
  const onBlur = () => setHoveredId(null);

  if (item.kind === 'external' && item.href) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noreferrer"
        className={LINK_CLASS}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        {item.floatingLabel}
      </a>
    );
  }
  if (item.kind === 'route' && item.href) {
    return (
      <Link
        to={item.href as '/works' | '/about' | '/books' | '/uses'}
        className={LINK_CLASS}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        {item.label}
      </Link>
    );
  }
  return null;
}

/**
 * Keyboard, screen-reader, and WebGL-fallback navigation menu.
 * Visually hidden while the 3D diorama is active unless focused by Tab,
 * matching craftz.dog's uncluttered diorama canvas.
 */
export function DioramaTextLinks() {
  const { sceneFailed } = useStage();
  const visibility = sceneFailed
    ? 'fixed'
    : 'sr-only focus-within:not-sr-only focus-within:fixed';

  return (
    <nav
      aria-label="Site navigation"
      className={`top-16 left-6 z-20 rounded-lg bg-stone-950/75 p-2 backdrop-blur ${visibility}`}
    >
      <ul className="space-y-0.5 font-pixel">
        {ALL_INTERACTIONS.filter((i) => i.kind !== 'easter-egg').map((item) => (
          <li key={item.id}>
            <AccessibleLink item={item} />
          </li>
        ))}
      </ul>
    </nav>
  );
}
