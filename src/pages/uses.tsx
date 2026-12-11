import { PageHeading, SectionHeading } from '../components/craftz-ui';
import { TerminalOverlay } from '../components/TerminalOverlay';

interface SpecGroup {
  heading: string;
  items: ReadonlyArray<{ label: string; detail: string }>;
}

const SPEC_GROUPS: readonly SpecGroup[] = [
  {
    heading: 'Workstation',
    items: [
      { label: 'Display', detail: '45" curved ultrawide monitor (Tower of Babel idle wallpaper)' },
      { label: 'Machine', detail: 'MacBook docked vertically behind the screen + Arch Linux daily' },
      { label: 'Keyboard', detail: 'Split ergonomic mechanical keyboard with top-left rotary knob' },
      { label: 'Mouse', detail: 'Wireless white mouse on an illustrated desk mat' },
    ],
  },
  {
    heading: 'Audio & Homelab',
    items: [
      { label: 'Headphones', detail: 'Dual audiophile over-ear headphones on desk stands' },
      { label: 'Homelab', detail: 'Compact 3U rack tucked under the left wing running self-hosted services' },
    ],
  },
  {
    heading: 'Retro & Hobbies',
    items: [
      { label: 'Handhelds', detail: 'Nintendo 3DS & Nintendo DS Lite' },
      { label: 'Pokemon', detail: 'Pokemon Champions (GM2 peak, grinding for Champion)' },
      { label: 'Coffee', detail: 'Daily pour-over / espresso mug on the right wing' },
    ],
  },
  {
    heading: 'Software',
    items: [
      { label: 'Editor', detail: 'Neovim (vim, btw)' },
      { label: 'OS', detail: 'Arch Linux & macOS' },
      { label: 'This Site', detail: 'Blender 5.3, Three.js, React Three Fiber, Waku, Tailwind CSS, MDX' },
    ],
  },
];

export default async function UsesPage() {
  return (
    <>
      <title>Uses · Renan Bez</title>
      <TerminalOverlay section="uses">
        <PageHeading>Uses</PageHeading>
        <p className="mt-3 leading-relaxed text-stone-300">
          The desk gear, audio setup, homelab, retro handhelds, and software modeled in the 3D
          diorama.
        </p>

        {SPEC_GROUPS.map((group) => (
          <section key={group.heading}>
            <SectionHeading>{group.heading}</SectionHeading>
            <dl className="space-y-2.5 leading-relaxed">
              {group.items.map((item) => (
                <div key={item.label} className="sm:flex sm:gap-4">
                  <dt className="shrink-0 font-pixel text-base text-stone-400 sm:w-36 sm:pt-0.5">
                    {item.label}
                  </dt>
                  <dd className="text-stone-200">{item.detail}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </TerminalOverlay>
    </>
  );
}

export const getConfig = async () => {
  return {
    render: 'static',
  } as const;
};
