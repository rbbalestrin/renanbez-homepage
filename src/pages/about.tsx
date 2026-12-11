import { TerminalOverlay } from '../components/TerminalOverlay';
import AboutContent from '../content/about.mdx';

export default async function AboutPage() {
  return (
    <>
      <title>About · Renan Bez</title>
      <TerminalOverlay section="about">
        <AboutContent />
      </TerminalOverlay>
    </>
  );
}

export const getConfig = async () => {
  return {
    render: 'static',
  } as const;
};
