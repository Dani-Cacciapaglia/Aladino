import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // I font dell'immagine di condivisione si leggono da disco: vanno inclusi nel bundle del server.
  outputFileTracingIncludes: { '/api/condividi': ['./assets/fonts/**'] },
  images: {
    // Le immagini prodotto arrivano dai negozi (Amazon, Etsy, botteghe): solo https.
    // Quando il catalogo si stabilizza conviene restringere ai domini usati davvero.
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
    formats: ['image/avif', 'image/webp'],
  },
}

export default nextConfig
