import { TerminalOverlay } from '../components/TerminalOverlay';
import UsesContent from '../content/uses.mdx';

export default async function UsesPage() {
  return (
    <>
      <title>Uses · Renan Bez</title>
      <TerminalOverlay section="uses">
        <UsesContent />
      </TerminalOverlay>
    </>
  );
}

export const getConfig = async () => {
  return {
    render: 'static',
  } as const;
};
