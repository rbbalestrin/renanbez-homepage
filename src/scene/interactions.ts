import type { Object3D } from 'three';

export type InteractionId =
  | 'works'
  | 'about'
  | 'books'
  | 'uses'
  | 'substack'
  | 'letterboxd'
  | 'pokemon'
  | 'coffee';

export type InteractionKind = 'route' | 'external' | 'easter-egg';

export interface InteractionTarget {
  id: InteractionId;
  kind: InteractionKind;
  label: string;
  objectLabel: string;
  command: string;
  subtitle: string;
  accent: string;
  href?: string;
  nodes: readonly string[];
}

export const INTERACTIONS: Record<InteractionId, InteractionTarget> = {
  works: {
    id: 'works',
    kind: 'route',
    label: '/works',
    objectLabel: 'Workstation',
    command: 'cd ~/works',
    subtitle: 'Selected software, products & experiments',
    accent: '#60a5fa',
    href: '/works',
    nodes: ['monitor_body', 'monitor_screen', 'split_keyboard', 'mouse_pad'],
  },
  about: {
    id: 'about',
    kind: 'route',
    label: '/about',
    objectLabel: 'MacBook Vertical',
    command: 'cat ~/about.md',
    subtitle: 'Renan Bez · Brazil · vim/arch, btw',
    accent: '#a78bfa',
    href: '/about',
    nodes: ['macbook_vertical'],
  },
  books: {
    id: 'books',
    kind: 'route',
    label: '/books',
    objectLabel: 'Bookshelf & Desk Book',
    command: 'ls ~/books',
    subtitle: 'Reading log · Currently: Four Thousand Weeks',
    accent: '#f59e0b',
    href: '/books',
    nodes: ['bookshelf', 'current_book'],
  },
  uses: {
    id: 'uses',
    kind: 'route',
    label: '/uses',
    objectLabel: 'Audio & Homelab',
    command: 'neofetch --uses',
    subtitle: 'Audiophile cans, split keeb, 3U homelab & tools',
    accent: '#22d3ee',
    href: '/uses',
    nodes: ['headphones_stand', 'homelab_rack'],
  },
  substack: {
    id: 'substack',
    kind: 'external',
    label: 'Substack ↗',
    objectLabel: 'Desk Notebook',
    command: 'open renanbez.substack.com',
    subtitle: 'Essays and notes on things I like',
    accent: '#fb923c',
    href: 'https://renanbez.substack.com/',
    nodes: ['center_notebook'],
  },
  letterboxd: {
    id: 'letterboxd',
    kind: 'external',
    label: 'Letterboxd ↗',
    objectLabel: 'Poster Gallery',
    command: 'open letterboxd.com/rbbalestrin',
    subtitle: 'Film diary, ratings & favorites',
    accent: '#4ade80',
    href: 'https://letterboxd.com/rbbalestrin/',
    nodes: ['wall_poster'],
  },
  pokemon: {
    id: 'pokemon',
    kind: 'easter-egg',
    label: 'GM2 · Pokémon',
    objectLabel: 'Porygon & Gengar',
    command: 'battle --rank gm2',
    subtitle: 'Pokemon Champions GM2 · Road to Champion',
    accent: '#f43f5e',
    nodes: ['porygon_plush', 'gengar_plush'],
  },
  coffee: {
    id: 'coffee',
    kind: 'easter-egg',
    label: 'Refill Coffee',
    objectLabel: 'Coffee Mug',
    command: 'brew --pour-over',
    subtitle: 'Coffee addicted · Click for fresh steam',
    accent: '#f97316',
    nodes: ['coffee_mug', 'Steam hit area', 'coffee_steam_anchor'],
  },
};

const NODE_TO_INTERACTION = new Map<string, InteractionId>();
for (const target of Object.values(INTERACTIONS)) {
  for (const nodeName of target.nodes) {
    NODE_TO_INTERACTION.set(nodeName, target.id);
    NODE_TO_INTERACTION.set(nodeName.replace(/\s+/g, '_'), target.id);
  }
}

export function resolveInteractionFromObject(object: Object3D | null): InteractionId | null {
  let cursor: Object3D | null = object;
  while (cursor) {
    const exact = NODE_TO_INTERACTION.get(cursor.name);
    if (exact) return exact;
    cursor = cursor.parent;
  }
  return null;
}

export function interactionFromPathname(pathname: string): InteractionId | null {
  switch (pathname) {
    case '/works':
      return 'works';
    case '/about':
      return 'about';
    case '/books':
      return 'books';
    case '/uses':
      return 'uses';
    default:
      return null;
  }
}

export const SOCIAL_LINKS = [
  { label: 'Substack', href: 'https://renanbez.substack.com/' },
  { label: 'Letterboxd', href: 'https://letterboxd.com/rbbalestrin/' },
  { label: 'GitHub', href: 'https://github.com/rbbalestrin' },
  { label: 'X', href: 'https://twitter.com/themirsbible' },
] as const;

export const ROUTE_LINKS = [
  { id: 'works' as const, label: 'works', href: '/works' },
  { id: 'about' as const, label: 'about', href: '/about' },
  { id: 'books' as const, label: 'books', href: '/books' },
  { id: 'uses' as const, label: 'uses', href: '/uses' },
] as const;
