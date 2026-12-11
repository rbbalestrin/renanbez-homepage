import type { ReactNode } from 'react';
import { Link } from 'waku';

export const TEXT_LINK_CLASS_NAME =
  'text-campfire underline decoration-campfire/40 underline-offset-4 hover:decoration-campfire';

export function ExternalLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  );
}

export function TextLink({
  href,
  className = TEXT_LINK_CLASS_NAME,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  if (href.startsWith('http://') || href.startsWith('https://')) {
    return (
      <ExternalLink href={href} className={className}>
        {children}
      </ExternalLink>
    );
  }
  return (
    <Link to={href as '/' | '/works' | '/about' | '/books' | '/uses'} className={className}>
      {children}
    </Link>
  );
}

export function PageHeading({ children }: { children: ReactNode }) {
  return <h1 className="text-4xl font-bold tracking-tight text-stone-50">{children}</h1>;
}

export function SectionHeading({ children }: { children: ReactNode }) {
  return <h2 className="mt-10 mb-4 font-pixel text-2xl text-campfire">{children}</h2>;
}

const CARD_CLASS_NAME =
  'group block border-2 border-night-sky bg-night-sky/30 outline-none transition-colors hover:border-campfire focus-visible:border-campfire';

export function LinkCard({
  href,
  title,
  image,
  eyebrow,
  badge,
  children,
}: {
  href: string;
  title: string;
  image?: string | null;
  eyebrow?: string;
  badge?: string;
  children?: ReactNode;
}) {
  return (
    <TextLink href={href} className={CARD_CLASS_NAME}>
      {image && (
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          className="aspect-video w-full object-cover"
        />
      )}
      <span className="block p-5">
        {(eyebrow || badge) && (
          <span className="mb-1.5 flex items-center justify-between gap-2">
            {eyebrow && <span className="font-pixel text-sm text-stone-400">{eyebrow}</span>}
            {badge && (
              <span className="bg-night-sky px-2 py-0.5 font-pixel text-xs text-campfire">
                {badge}
              </span>
            )}
          </span>
        )}
        <span className="block text-xl font-bold text-stone-50 group-hover:text-campfire">
          {title}
        </span>
        {children && <span className="mt-1 block text-base text-stone-300">{children}</span>}
      </span>
    </TextLink>
  );
}

export const MDX_COMPONENTS = {
  h1: ({ children }: { children?: ReactNode }) => <PageHeading>{children}</PageHeading>,
  h2: ({ children }: { children?: ReactNode }) => <SectionHeading>{children}</SectionHeading>,
  h3: ({ children }: { children?: ReactNode }) => (
    <h3 className="mt-6 mb-2 text-xl font-bold text-stone-50">{children}</h3>
  ),
  p: ({ children }: { children?: ReactNode }) => (
    <p className="mb-4 leading-relaxed text-stone-200">{children}</p>
  ),
  ul: ({ children }: { children?: ReactNode }) => (
    <ul className="mb-4 list-disc space-y-1 pl-5 leading-relaxed text-stone-200">{children}</ul>
  ),
  a: ({ href, children }: { href?: string; children?: ReactNode }) => (
    <TextLink href={href ?? '/'}>{children}</TextLink>
  ),
  strong: ({ children }: { children?: ReactNode }) => (
    <strong className="font-bold text-stone-50">{children}</strong>
  ),
  blockquote: ({ children }: { children?: ReactNode }) => (
    <blockquote className="my-5 border-l-4 border-night-sky pl-4 text-stone-300">
      {children}
    </blockquote>
  ),
  code: ({ children }: { children?: ReactNode }) => (
    <code className="bg-night-sky px-1.5 py-0.5 font-pixel text-base text-campfire">
      {children}
    </code>
  ),
};
