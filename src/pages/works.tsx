import { TerminalOverlay } from '../components/TerminalOverlay';
import WorksContent from '../content/works.mdx';

export default async function WorksPage() {
  return (
    <>
      <title>Works · Renan Bez</title>
      <TerminalOverlay section="works">
        <WorksContent />
      </TerminalOverlay>
    </>
  );
}

export const getConfig = async () => {
  return {
    render: 'static',
  } as const;
};
