import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Setara Helmet: hanya sumber sendiri, ditambah tile dan iframe OpenStreetMap. Next.js butuh skrip inline untuk hidrasi;
// mode pengembangan juga butuh eval untuk Fast Refresh.
const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://tile.openstreetmap.org",
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-src https://www.openstreetmap.org",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
    async redirects() {
        return [
            ...["/home02","/home03","/home04","/home05","/blog-standard","/blog-grid","/blog-list"].map(source=>({source,destination:"/",permanent:false})),
            ...["/listing-topmap-list","/listing-left-sidebar","/listing-right-sidebar","/listing-half-map-grid","/listing-half-map-list"].map(source=>({source,destination:"/listing-topmap-grid",permanent:false})),
            // Alamat detail lama; /kos/:id dialihkan lagi ke alamat lengkap dengan slug.
            ...[1,2,3,4].map(variant=>({source:`/property-details-${variant}/:id`,destination:"/kos/:id",permanent:true})),
            {source:"/blog-post-1/:id",destination:"/",permanent:false},
            {source:"/blog-post-2/:id",destination:"/",permanent:false},
            {source:"/our-pricing",destination:"/contacts",permanent:false},
        ];
    },
    async headers() {
        return [{
            source: "/:path*",
            headers: [
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
                { key: "Content-Security-Policy", value: csp },
                { key: "X-Frame-Options", value: "DENY" },
                // Diabaikan browser bila lewat http, jadi aman untuk pengembangan lokal.
                { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
                { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
            ],
        }];
    },
    // Browser memanggil API lewat origin yang sama; tidak perlu CORS.
    async rewrites() {
        const api = process.env.API_URL ?? "http://localhost:8080";
        return [
            { source: "/api/v1/:path*", destination: `${api}/api/v1/:path*` },
            // Foto unggahan pemilik disajikan API.
            { source: "/media/:name", destination: `${api}/media/:name` },
        ];
    },
};

export default function createNextConfig(phase: string): NextConfig {
    return {
        ...nextConfig,
        // Production builds must not replace modules served by the dev server.
        distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    };
}
