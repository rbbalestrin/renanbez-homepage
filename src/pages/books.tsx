import { TerminalOverlay } from '../components/TerminalOverlay';
import BooksContent from '../content/books.mdx';

export default async function BooksPage() {
  return (
    <>
      <title>Books · Renan Bez</title>
      <TerminalOverlay section="books">
        <BooksContent />
      </TerminalOverlay>
    </>
  );
}

export const getConfig = async () => {
  return {
    render: 'static',
  } as const;
};
