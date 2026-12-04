import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    images: {
        formats: ["image/avif", "image/webp"],
        // Só estas pastas passam pelo otimizador (bloqueia uso do /_next/image com qualquer outro caminho).
        localPatterns: [
            { pathname: "/brand/**", search: "" },
            { pathname: "/api/post-images/**", search: "" },
            { pathname: "/api/mock-media/**", search: "" },
        ],
    },
    experimental: {
        serverActions: {
            // Até 5 imagens de 5 MB por publicação com perfil.
            bodySizeLimit: "26mb",
        },
    },
};

export default nextConfig;
