import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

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
                // Mencegah halaman dibingkai situs lain (clickjacking). CSP lengkap menyusul bersama halaman akun.
                { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
                { key: "X-Frame-Options", value: "DENY" },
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
