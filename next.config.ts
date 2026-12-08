import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    // Regras e anonimato agora fazem parte da página Infos e FAQ (links antigos continuam funcionando).
    async redirects() {
        return [
            { source: "/rules", destination: "/faq?topic=rules", permanent: true },
            { source: "/anonymity", destination: "/faq?topic=anonymity", permanent: true },
        ];
    },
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
