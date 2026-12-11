import { LinkCard, PageHeading } from '../components/craftz-ui';
import { TerminalOverlay } from '../components/TerminalOverlay';

interface WorkItem {
  slug: string;
  title: string;
  eyebrow: string;
  years: string;
  href: string;
  image?: string;
  summary: string;
}

const FEATURED_WORKS: readonly WorkItem[] = [
  {
    slug: 'apta',
    title: 'Apta',
    eyebrow: 'Product & Engineering',
    years: 'Now',
    href: 'https://apta.agency',
    summary: 'Software product engineering, agency craft, and ERP architecture.',
  },
  {
    slug: 'renanbez-homepage',
    title: 'renanbez.com',
    eyebrow: '3D Voxel Diorama',
    years: '2026',
    href: 'https://github.com/rbbalestrin/renanbez-homepage',
    image: '/images/diorama-fallback.png',
    summary:
      'Nighttime 3D voxel home office built in Blender, React Three Fiber, Waku, and Tailwind CSS.',
  },
];

const EXPERIMENTS: readonly WorkItem[] = [
  {
    slug: 'pokemon-album-sprite',
    title: 'Pokemon Album Sprite',
    eyebrow: 'Web Toy',
    years: 'Side Project',
    href: 'https://pokemon-album-sprite.vercel.app',
    summary: 'Playful web app pairing Pokemon sprites with album cover aesthetics.',
  },
  {
    slug: 'falconia',
    title: 'Falconia',
    eyebrow: 'Interactive',
    years: 'Experiment',
    href: 'https://1glpnm.csb.app',
    summary: 'Interactive browser visual experiment.',
  },
  {
    slug: 'github',
    title: 'More on GitHub',
    eyebrow: 'Open Source',
    years: '2016–Now',
    href: 'https://github.com/rbbalestrin',
    summary: 'Browse all public repositories, dotfiles, and experiments.',
  },
];

export default async function WorksPage() {
  return (
    <>
      <title>Works · Renan Bez</title>
      <TerminalOverlay section="works">
        <section>
          <PageHeading>Works</PageHeading>
          <div className="mt-6 grid items-start gap-4 sm:grid-cols-2">
            {FEATURED_WORKS.map((work) => (
              <LinkCard
                key={work.slug}
                href={work.href}
                title={work.title}
                eyebrow={work.eyebrow}
                badge={work.years}
                image={work.image}
              >
                {work.summary}
              </LinkCard>
            ))}
          </div>
        </section>

        <section className="mt-10 border-t-4 border-night-sky pt-8">
          <h2 className="text-3xl font-bold tracking-tight text-stone-50">Side Projects</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {EXPERIMENTS.map((work) => (
              <LinkCard
                key={work.slug}
                href={work.href}
                title={work.title}
                eyebrow={work.eyebrow}
                badge={work.years}
              >
                {work.summary}
              </LinkCard>
            ))}
          </div>
        </section>
      </TerminalOverlay>
    </>
  );
}

export const getConfig = async () => {
  return {
    render: 'static',
  } as const;
};
