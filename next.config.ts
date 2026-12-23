import type { NextConfig } from "next";

const ONE_YEAR_S = 60 * 60 * 24 * 365;
const THIRTY_DAYS_S = 60 * 60 * 24 * 30;
const ONE_DAY_S = 60 * 60 * 24;

const IMMUTABLE = `public, max-age=${ONE_YEAR_S}, immutable`;
const FIVE_MINUTES_S = 60 * 5;
/* /brand, /cursor and /fonts keep their names across asset rebuilds, so they must not be immutable or cached for weeks.
   Fresh for 5 minutes, then served stale while revalidating (ETag, usually a 304) for a day. */
const SHORT_REVALIDATE = `public, max-age=${FIVE_MINUTES_S}, stale-while-revalidate=${ONE_DAY_S}`;

/* React's development tools need eval and a socket for live reload. Production allows neither. */
const IS_DEV = process.env.NODE_ENV === "development";

/* Everything the site uses comes from its own address, so nothing else may load, connect, frame it or receive a form.
   The page is built ahead of time, so its inline scripts and styles cannot carry a per-visit nonce. */
const PAGE_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${IS_DEV ? " 'unsafe-eval'" : ""}`,
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  `connect-src 'self'${IS_DEV ? " ws:" : ""}`,
  "object-src 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

/* An SVG opened on its own counts as a page. It may draw itself and nothing more. */
const SVG_POLICY = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'none'; sandbox";

/* Every way to write an address that ends in .svg, percent-encoded letters included. */
const SVG_FILES = "/:file(.*(?:\\.|%2[eE])(?:[sS]|%[57]3)(?:[vV]|%[57]6)(?:[gG]|%[46]7))";

/* HSTS is not here because the host already sends it. */
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: PAGE_POLICY },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), hid=(), midi=(), serial=(), display-capture=()",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: THIRTY_DAYS_S,
    /* Only the brand folders are resized, and only to widths the page asks for. The copies in _previews and _thumbs are
       already small, and 1920 is wider than every source picture. */
    localPatterns: [{ pathname: "/brand/[^_]*/**", search: "" }],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [64, 96, 128, 256, 384],
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      { source: SVG_FILES, headers: [{ key: "Content-Security-Policy", value: SVG_POLICY }] },
      { source: "/_next/static/:path*", headers: [{ key: "Cache-Control", value: IMMUTABLE }] },
      { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: SHORT_REVALIDATE }] },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: SHORT_REVALIDATE }] },
      { source: "/cursor/:path*", headers: [{ key: "Cache-Control", value: SHORT_REVALIDATE }] },
    ];
  },
};

export default nextConfig;
