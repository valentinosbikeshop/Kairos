import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KAIROS — Disciplina y Entrenamiento',
    short_name: 'KAIROS',
    description:
      'Entrenamiento personal inteligente, rutinas adaptativas y control preciso.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0B0A0E',
    theme_color: '#0B0A0E',
    lang: 'es-ES',
    categories: ['fitness', 'health', 'sports'],
    icons: [
      {
        src: '/icon',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
