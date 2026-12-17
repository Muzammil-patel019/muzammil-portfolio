import type { NextConfig } from "next";
// Historical playtests pin these image bytes. Do not change archived hashes.
const archivedBlackoutImages = {
  "blue_plaster_weathered.webp": "66a6dfeb634333a1572becbcae3d5ce29bfc201c",
  "damaged_plaster.webp": "aa5c32a15b2d71f30d66126d68807ccd57e9bc7a",
  "dirty_tiles.webp": "966e49a08f79bebc50cc179ff7a99a040bd52f78",
  "fl.webp": "31903775bc5b114c869ce3637e7e23bdf5e6d1a9",
  "monsoon.webp": "77e15a0ca36804648041639b34c393bb61192a78",
  "peeling_painted_wall.webp": "1b52bbceef5af8b787e94cf72a98345e1a85a74d",
  "students.jpg": "329ae2c3682e2494e69f900587b6b9cfabae2354",
  "wood_table_worn.webp": "7bc81c6b90e4e1c8d24d16b0c6e5bc0455873704",
};
const legacyBlackoutVersions = ["0.12.2", "0.13.0", "0.14.0", "0.15.0"];

// Override entries here if the current game's art changes; leave the archive pinned.
const currentBlackoutImages = { ...archivedBlackoutImages };

const blackoutImageRewrites = (directory: string, images: Readonly<Record<string, string>>) =>
  Object.entries(images).map(([name, hash]) => ({
    source: `${directory}/${name}`,
    destination: `/game/blackout-assets/${hash}/${name}`,
  }));

const config: NextConfig = {
  poweredByHeader: false,
  // Vercel loads PDFKit's standard fonts via CommonJS at runtime.
  outputFileTracingIncludes: {
    "/api/pdf": ["./node_modules/pdfkit/js/standard-fonts/**/*.cjs"],
  },
  async redirects() {
    return [
      {
        source: "/game/dev/blackout/0.15.1/Hostel404-Blackout-0.15.1.apk",
        destination:
          "https://github.com/Muzammil-patel019/muzammil-portfolio/releases/download/hostel404-blackout-v0.15.1/Hostel404-Blackout-0.15.1.apk",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    const host = [{ type: "host" as const, value: "lab.muzammilpatel.com" }];
    return {
      beforeFiles: [
        ...blackoutImageRewrites("/game/blackout", currentBlackoutImages),
        ...legacyBlackoutVersions.flatMap((version) =>
          blackoutImageRewrites(`/game/dev/blackout/${version}`, archivedBlackoutImages),
        ),
        { source: "/game", destination: "/game/index.html" },
        { source: "/barcode-designer", destination: "/barcode-designer/index.html" },
        { source: "/", has: host, destination: "/lab" },
        { source: "/api/health", has: host, destination: "/api/lab/health" },
        {
          source: "/api/products/:path*",
          has: host,
          destination: "/api/lab/products/:path*",
        },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        source: "/game/downloads/:file*",
        headers: [
          { key: "Content-Disposition", value: "attachment" },
          { key: "Content-Type", value: "application/vnd.android.package-archive" },
        ],
      },
      {
        source: "/learning/:document(lab|lab.html|index.html|role.html)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        ],
      },
      {
        source: "/subscriptions/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/shared/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/group/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/organizer/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/dashboard/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/cards/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};
export default config;
