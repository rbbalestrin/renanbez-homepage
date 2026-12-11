import '../styles.css';

import type { ReactNode } from 'react';
import { StageShell } from '../components/StageShell';

type RootLayoutProps = { children: ReactNode };

export default async function RootLayout({ children }: RootLayoutProps) {
  return (
    <>
      <meta
        name="description"
        content="Renan Bez — nighttime 3D voxel home office diorama, works, books, and uses."
      />
      <meta name="theme-color" content="#060914" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=DotGothic16&family=Nunito:ital,wght@0,400;0,700;1,400;1,700&display=swap"
        precedence="font"
      />
      <StageShell>{children}</StageShell>
    </>
  );
}

export const getConfig = async () => {
  return {
    render: 'static',
  } as const;
};
