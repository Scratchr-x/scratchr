import type { NextConfig } from 'next';
// The site may not be framed (wallet clickjacking). NFT media sets its own sandboxed CSP and must stay embeddable.
const securityHeaders = [
 { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
 { key: 'X-Content-Type-Options', value: 'nosniff' },
 { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
 { key: 'X-Frame-Options', value: 'DENY' },
 { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
 { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
];
// Bundled artwork keeps its file name when replaced, so it is cached for an hour and refreshed in the background.
const assetCache = [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=604800' }];
// NEXT_OUTPUT=standalone builds the self-contained server used for cPanel (Passenger) hosting.
const config: NextConfig = { poweredByHeader: false,
 headers: async () => [
  { source: '/((?!api/nft/).*)', headers: securityHeaders },
  { source: '/cards/:path*', headers: assetCache }, { source: '/brand/:path*', headers: assetCache }, { source: '/fonts/:path*', headers: assetCache }
 ],
 agentRules: false, output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined, turbopack: { root: process.cwd() } };
export default config;
