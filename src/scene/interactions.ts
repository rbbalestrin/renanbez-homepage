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
  floatingLabel: string;
  panelTitle: string;
  buttonLabel: string;
  objectLabel: string;
  command: string;
  subtitle: string;
  accent: string;
  href?: string;
  /** Preferred node used to anchor the floating 3D label */
  anchorNode: string;
  nodes: readonly string[];
}

export const INTERACTIONS: Record<InteractionId, InteractionTarget> = {
  works: {
    id: 'works',
    kind: 'route',
    label: 'Works',
    floatingLabel: 'Works',
    panelTitle: '~/works',
    buttonLabel: 'Open',
    objectLabel: 'Workstation',
    command: 'cd ~/works',
    subtitle: 'Selected software, products & experiments',
    accent: '#60a5fa',
    href: '/works',
    anchorNode: 'monitor_body',
    nodes: ['monitor_body', 'monitor_screen', 'split_keyboard', 'mouse_pad'],
  },
  about: {
    id: 'about',
    kind: 'route',
    label: 'About',
    floatingLabel: 'About',
    panelTitle: '~/about',
    buttonLabel: 'Open',
    objectLabel: 'MacBook',
    command: 'cat ~/about.md',
    subtitle: 'Renan Bez · Brazil · vim/arch, btw',
    accent: '#a78bfa',
    href: '/about',
    anchorNode: 'macbook_vertical',
    nodes: ['macbook_vertical'],
  },
  books: {
    id: 'books',
    kind: 'route',
    label: 'Books',
    floatingLabel: 'Books',
    panelTitle: '~/books',
    buttonLabel: 'Open',
    objectLabel: 'Bookshelf',
    command: 'ls ~/books',
    subtitle: 'Reading log · Currently: Four Thousand Weeks',
    accent: '#f6c56b',
    href: '/books',
    anchorNode: 'bookshelf',
    nodes: ['bookshelf', 'current_book'],
  },
  uses: {
    id: 'uses',
    kind: 'route',
    label: 'Uses',
    floatingLabel: 'Uses',
    panelTitle: '~/uses',
    buttonLabel: 'Open',
    objectLabel: 'Audio & Homelab',
    command: 'neofetch --uses',
    subtitle: 'Audiophile cans, split keeb, 3U homelab & tools',
    accent: '#22d3ee',
    href: '/uses',
    anchorNode: 'headphones_stand',
    nodes: ['headphones_stand', 'homelab_rack'],
  },
  substack: {
    id: 'substack',
    kind: 'external',
    label: 'Substack',
    floatingLabel: 'Substack ↗',
    panelTitle: '~/substack',
    buttonLabel: 'Visit',
    objectLabel: 'Notebook',
    command: 'open renanbez.substack.com',
    subtitle: 'Essays and notes on things I like',
    accent: '#fb923c',
    href: 'https://renanbez.substack.com/',
    anchorNode: 'center_notebook',
    nodes: ['center_notebook'],
  },
  letterboxd: {
    id: 'letterboxd',
    kind: 'external',
    label: 'Letterboxd',
    floatingLabel: 'Letterboxd ↗',
    panelTitle: '~/letterboxd',
    buttonLabel: 'Visit',
    objectLabel: 'Wall Posters',
    command: 'open letterboxd.com/rbbalestrin',
    subtitle: 'Film diary, ratings & favorites',
    accent: '#4ade80',
    href: 'https://letterboxd.com/rbbalestrin/',
    anchorNode: 'wall_poster',
    nodes: ['wall_poster'],
  },
  pokemon: {
    id: 'pokemon',
    kind: 'easter-egg',
    label: 'Pokemon GM2',
    floatingLabel: 'Pokemon GM2',
    panelTitle: '~/pokemon',
    buttonLabel: 'Cheer',
    objectLabel: 'Porygon & Gengar',
    command: 'battle --rank gm2',
    subtitle: 'Pokemon Champions GM2 · Road to Champion',
    accent: '#f43f5e',
    anchorNode: 'porygon_plush',
    nodes: ['porygon_plush', 'gengar_plush'],
  },
  coffee: {
    id: 'coffee',
    kind: 'easter-egg',
    label: 'Coffee',
    floatingLabel: 'Coffee',
    panelTitle: '~/coffee',
    buttonLabel: 'Refill',
    objectLabel: 'Coffee Mug',
    command: 'brew --pour-over',
    subtitle: 'Coffee addicted · Click for fresh steam',
    accent: '#f97316',
    anchorNode: 'coffee_mug',
    nodes: ['coffee_mug', 'Steam hit area', 'coffee_steam_anchor'],
  },
};

export const ALL_INTERACTIONS = Object.values(INTERACTIONS);

const NODE_TO_INTERACTION = new Map<string, InteractionId>();
for (const target of ALL_INTERACTIONS) {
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
