import type { ReactNode } from 'react';
import {
  ExternalLink,
  LinkCard,
  PageHeading,
  SectionHeading,
  TEXT_LINK_CLASS_NAME,
  TextLink,
} from '../components/craftz-ui';
import { TerminalOverlay } from '../components/TerminalOverlay';

const BIO: ReadonlyArray<{ id: string; when: string; what: ReactNode }> = [
  { id: 'coding', when: '2016', what: 'Started programming and building things for the web.' },
  {
    id: 'robotics',
    when: 'Robotics',
    what: '2x National Robotics Champion in Brazil.',
  },
  {
    id: 'degree',
    when: 'Comp Sci',
    what: 'Computer Science (8/8).',
  },
  {
    id: 'pokemon',
    when: 'Pokemon',
    what: 'Hit GM2 in Pokemon Champions, still grinding for Champion.',
  },
  {
    id: 'now',
    when: 'Now',
    what: (
      <>
        Building software at <TextLink href="https://apta.agency">Apta</TextLink>, writing on{' '}
        <TextLink href="https://renanbez.substack.com/">Substack</TextLink>, and crafting this
        corner of the internet.
      </>
    ),
  },
];

const PROFILES = [
  { service: 'GitHub', handle: '@rbbalestrin', href: 'https://github.com/rbbalestrin' },
  { service: 'Substack', handle: 'renanbez.substack.com', href: 'https://renanbez.substack.com/' },
  {
    service: 'Letterboxd',
    handle: '@rbbalestrin',
    href: 'https://letterboxd.com/rbbalestrin/',
  },
  { service: 'X', handle: '@themirsbible', href: 'https://twitter.com/themirsbible' },
] as const;

export default async function AboutPage() {
  return (
    <>
      <title>About Renan Bez</title>
      <TerminalOverlay section="about">
        <section className="flex flex-col-reverse gap-6 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="mb-3 text-stone-300">
              {"Hello, I'm a software developer based in Brazil!"}
            </p>
            <PageHeading>Renan Bez</PageHeading>
            <p className="mt-2 text-stone-300">
              Developer · 2x Robotics Champ · Pokemon GM2 · vim &amp; arch, btw
            </p>
          </div>
          <img
            src="/images/renan.jpg"
            alt="Renan Bez"
            width={120}
            height={120}
            className="size-28 rounded-full border-4 border-night-sky object-cover sm:size-32"
          />
        </section>

        <section>
          <SectionHeading>Work</SectionHeading>
          <p className="leading-relaxed text-stone-200">
            Just a guy looking to code, play Pokemon, live, and learn. I have been programming since
            2016 and love building thoughtful software, tools, and interfaces from my L-shaped
            corner desk. When not writing code, I am usually reading, watching movies, tinkering
            with retro handhelds or my homelab, and brewing another cup of coffee.
          </p>
          <p className="mt-4">
            <TextLink href="/works">My portfolio →</TextLink>
          </p>
        </section>

        <section>
          <SectionHeading>Bio</SectionHeading>
          <dl className="space-y-2 leading-relaxed">
            {BIO.map((entry) => (
              <div key={entry.id} className="sm:flex sm:gap-4">
                <dt className="shrink-0 font-bold text-stone-50 sm:w-36">{entry.when}</dt>
                <dd className="text-stone-200">{entry.what}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <SectionHeading>I ♥</SectionHeading>
          <p className="leading-relaxed text-stone-200">
            <TextLink href="/books">Books</TextLink>,{' '}
            <TextLink href="https://letterboxd.com/rbbalestrin/">Cinema</TextLink>, Retro Tech (3DS
            &amp; DS Lite), Audiophile Gear, Homelab, Pokemon, Pour-Over Coffee
          </p>
        </section>

        <section>
          <SectionHeading>On the web</SectionHeading>
          <ul className="mb-6 space-y-1">
            {PROFILES.map((profile) => (
              <li key={profile.href}>
                <span className="inline-block w-28 font-pixel text-base text-stone-400">
                  {profile.service}
                </span>
                <ExternalLink href={profile.href} className={TEXT_LINK_CLASS_NAME}>
                  {profile.handle}
                </ExternalLink>
              </li>
            ))}
          </ul>
          <div className="grid gap-4 sm:grid-cols-2">
            <LinkCard
              href="https://renanbez.substack.com/"
              title="Substack"
              eyebrow="Writing"
            >
              Long-form notes and essays about software, books, and things I like
            </LinkCard>
            <LinkCard
              href="https://letterboxd.com/rbbalestrin/"
              title="Letterboxd"
              eyebrow="Cinema"
            >
              Film diary, ratings, and favorite watches
            </LinkCard>
          </div>
        </section>

        <section>
          <SectionHeading>Substack</SectionHeading>
          <p className="mb-4 leading-relaxed text-stone-200">
            I write about things I like: software craft, books, retro tech, and ideas worth
            revisiting.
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
