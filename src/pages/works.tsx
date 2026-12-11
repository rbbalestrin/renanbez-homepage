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
    slug: 'renanbez-homepage',
    title: 'renanbez.com',
    eyebrow: '3D Voxel Diorama',
    years: '2026',
    href: 'https://github.com/rbbalestrin/renanbez-homepage',
    image: '/images/diorama-fallback.webp',
    summary:
      'Nighttime 3D voxel home office modeled in Blender and rendered live in React Three Fiber on Waku, Tailwind CSS, and MDX.',
  },
  {
    slug: 'apta',
    title: 'Apta',
    eyebrow: 'Product & Engineering',
    years: 'Now',
    href: 'https://apta.agency',
    summary: 'Software product engineering, agency craft, and ERP systems.',
  },
  {
    slug: 'livros-lidos',
    title: 'Livros Lidos',
    eyebrow: 'TypeScript',
    years: 'Web App',
    href: 'https://github.com/rbbalestrin/livros-lidos',
    summary: 'Social reading log built to track, rate, and share books.',
  },
  {
    slug: 'tcc-rag-fact-checking',
    title: 'RAG Fact-Checking (pt-BR)',
    eyebrow: 'CS Thesis · LLMs + RAG',
    years: 'Research',
    href: 'https://github.com/rbbalestrin/tcc-rag-fact-checking',
    summary:
      'Automated fact-checking pipeline in Brazilian Portuguese using LLMs and retrieval-augmented generation (URI Erechim).',
  },
];

const SYSTEMS_AND_ML: readonly WorkItem[] = [
  {
    slug: 'hector',
    title: 'Hector',
    eyebrow: 'Rust',
    years: 'Editor',
    href: 'https://github.com/rbbalestrin/hector',
    summary: 'Fast terminal text editor built from scratch in Rust.',
  },
  {
    slug: 'umamusume',
    title: 'Umamusume Language',
    eyebrow: 'Go',
    years: 'Interpreter',
    href: 'https://github.com/rbbalestrin/umamusume',
    summary: 'Custom programming language interpreter written in Go.',
  },
  {
    slug: 'self-driving-car',
    title: 'Self-Driving Car',
    eyebrow: 'Zero-Lib Neural Net',
    years: 'JavaScript',
    href: 'https://self-driving-car-phi.vercel.app',
    summary: 'Browser self-driving car simulation powered by neural networks with zero ML libraries.',
  },
  {
    slug: 'mnist-from-scratch',
    title: 'MNIST Neural Net',
    eyebrow: 'NumPy Only',
    years: 'Python',
    href: 'https://github.com/rbbalestrin/neural-network-no-TF-keras',
    summary:
      'Neural network classifying MNIST digits trained via gradient descent using pure NumPy and math.',
  },
];

const EXPERIMENTS: readonly WorkItem[] = [
  {
    slug: 'pokemon-album-sprite',
    title: 'Pokemon Album Sprite',
    eyebrow: 'Svelte',
    years: 'Web Toy',
    href: 'https://pokemon-album-sprite.vercel.app',
    summary: 'Playful app pairing Pokemon sprites with album cover aesthetics.',
  },
  {
    slug: 'igreja-3d',
    title: 'Igreja 3D',
    eyebrow: 'Three.js',
    years: '3D Web',
    href: 'https://igreja.renanbez.com',
    summary: 'Interactive 3D scene built for the browser.',
  },
  {
    slug: 'image-processing',
    title: 'Image Processing',
    eyebrow: 'TypeScript',
    years: 'Lab',
    href: 'https://image-processing-two-flax.vercel.app',
    summary: 'Interactive browser image processing filters and experiments.',
  },
  {
    slug: 'falconia',
    title: 'Falconia',
    eyebrow: 'JavaScript',
    years: 'Experiment',
    href: 'https://1glpnm.csb.app',
    summary: 'Interactive browser visual experiment.',
  },
];

export default async function WorksPage() {
  return (
    <>
      <title>Works · Renan Bez</title>
      <TerminalOverlay section="works">
        <section>
          <PageHeading>Works</PageHeading>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {FEATURED_WORKS.map((work, index) => (
              <div key={work.slug} className={index === 0 ? 'sm:col-span-2' : undefined}>
                <LinkCard
                  href={work.href}
                  title={work.title}
                  eyebrow={work.eyebrow}
                  badge={work.years}
                  image={work.image}
                >
                  {work.summary}
                </LinkCard>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10 border-t-4 border-night-sky pt-8">
          <h2 className="text-3xl font-bold tracking-tight text-stone-50">Systems &amp; ML</h2>
          <div className="mt-6 grid items-start gap-4 sm:grid-cols-2">
            {SYSTEMS_AND_ML.map((work) => (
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

        <section className="mt-10 border-t-4 border-night-sky pt-8">
          <h2 className="text-3xl font-bold tracking-tight text-stone-50">Web Toys &amp; 3D</h2>
          <div className="mt-6 grid items-start gap-4 sm:grid-cols-2">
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
