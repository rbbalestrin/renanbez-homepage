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
      <meta property="og:type" content="website" />
      <meta property="og:title" content="Renan Bez" />
      <meta
        property="og:description"
        content="Nighttime 3D voxel home office diorama — works, books, uses, and side quests."
      />
      <meta property="og:image" content="/images/diorama-og.jpg" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="Renan Bez" />
      <meta
        name="twitter:description"
        content="Nighttime 3D voxel home office diorama — works, books, uses, and side quests."
      />
      <meta name="twitter:image" content="/images/diorama-og.jpg" />
      <link rel="icon" type="image/png" href="/favicon.png" />
      <link rel="apple-touch-icon" href="/favicon.png" />
      {/* Preload 3D model and Draco WASM immediately in parallel with JS (zero waterfall) */}
      <link rel="preload" href="/models/office_diorama.glb" as="fetch" crossOrigin="anonymous" />
      <link rel="preload" href="/draco/draco_wasm_wrapper.js" as="fetch" crossOrigin="anonymous" />
      <link rel="preload" href="/draco/draco_decoder.wasm" as="fetch" crossOrigin="anonymous" />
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
