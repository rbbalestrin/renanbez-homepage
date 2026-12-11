import {
  ExternalLink,
  MDX_COMPONENTS,
  PageHeading,
  SectionHeading,
} from '../components/craftz-ui';
import { TerminalOverlay } from '../components/TerminalOverlay';
import BooksContent from '../content/books.mdx';

export default async function BooksPage() {
  return (
    <>
      <title>Books · Renan Bez</title>
      <TerminalOverlay section="books">
        <header className="mb-6 flex flex-wrap items-center gap-4">
          <PageHeading>Books</PageHeading>
          <span className="shrink-0 bg-night-sky px-2.5 py-0.5 font-pixel text-base text-campfire">
            Reading Log
          </span>
        </header>

        <section className="mb-8 border-2 border-night-sky bg-night-sky/30 p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-pixel text-sm text-campfire">ON THE DESK RIGHT NOW</span>
            <span className="bg-night-sky px-2 py-0.5 font-pixel text-xs text-stone-300">
              In progress
            </span>
          </div>
          <h2 className="text-2xl font-bold text-stone-50">
            Four Thousand Weeks: Time Management for Mortals
          </h2>
          <p className="mt-1 font-pixel text-base text-stone-400">Oliver Burkeman</p>
          <p className="mt-3 leading-relaxed text-stone-200">
            Sitting angled on the left wing of the desk. A sharp pushback against inbox-zero
            productivity culture: you only get about four thousand weeks, so the real game is
            choosing what to neglect on purpose.
          </p>
        </section>

        <section className="border-t-4 border-night-sky pt-6">
          <BooksContent components={MDX_COMPONENTS} />
        </section>

        <section>
          <SectionHeading>Longer essays</SectionHeading>
          <p className="mb-4 leading-relaxed text-stone-200">
            Full book reflections and essays also go out on Substack.
          </p>
          <ExternalLink
            href="https://renanbez.substack.com/"
            className="inline-block bg-campfire px-4 py-2 font-pixel text-lg text-night-sky outline-none hover:bg-amber-200 focus-visible:ring-2 focus-visible:ring-campfire focus-visible:ring-offset-2 focus-visible:ring-offset-night-sky"
          >
            Read on Substack
          </ExternalLink>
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
