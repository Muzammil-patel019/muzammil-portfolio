import type { NextConfig } from "next";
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
