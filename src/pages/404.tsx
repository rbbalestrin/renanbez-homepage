import { PageHeading, TextLink } from '../components/craftz-ui';
import { TerminalOverlay } from '../components/TerminalOverlay';

export default async function NotFoundPage() {
  return (
    <>
      <title>404 · Renan Bez</title>
      <TerminalOverlay section="about" titleOverride="~/404">
        <PageHeading>404</PageHeading>
        <p className="mt-4 leading-relaxed text-stone-200">
          Nothing on this shelf. Head back to the room and pick another object.
        </p>
        <p className="mt-6">
          <TextLink href="/">Return to the room →</TextLink>
        </p>
      </TerminalOverlay>
    </>
  );
}

export const getConfig = async () => {
  return {
    render: 'static',
  } as const;
};
