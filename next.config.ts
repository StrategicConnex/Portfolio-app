import type { NextConfig } from "next";
import { buildEnforcedCsp } from './src/lib/csp'

const isDev =
  process.env.NODE_ENV === 'development' || process.env.NODE_ENV === undefined
const contentSecurityPolicy = buildEnforcedCsp(isDev)

const securityHeaders = [
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  // COOP aisla el browsing context (mitiga ataques tipo XS-Leaks por
  // cross-origin window reference). Deliberadamente NO se añade
  // Cross-Origin-Embedder-Policy: require-corp, porque rompería la carga
  // cross-origin de PostHog y del RUM de SCAudit (sin cabecera CORP en esas
  // respuestas). Ver docs/superpowers/specs/2026-12-18-csp-nonce-spike.md.
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin',
  },
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'off',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains; preload',
  },
  {
    key: 'Content-Security-Policy',
    // `blob:` en script-src es necesario para los workers de módulo: troika
    // (texto 3D de @react-three/drei) genera el SDF de las fuentes en un
    // worker creado con `new Worker(URL.createObjectURL(blob))`. Sin esa
    // directiva, `worker-src` permite crear el worker pero el módulo que
    // importa dentro queda bloqueado, el worker no inicializa y la
    // excepción tumba el <Canvas> entero.
    // El único cambio por entorno es `unsafe-eval` en development: React lo
    // necesita para sus diagnósticos/stack traces y jamás lo usa en prod.
    value: contentSecurityPolicy,
  },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ['192.168.1.41'],
  turbopack: {
    root: __dirname,
  },
  images: {
    qualities: [100, 75],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
