import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    images: {
        formats: ["image/avif", "image/webp"],
    },
    experimental: {
        serverActions: {
            // Até 5 imagens de 5 MB por publicação com perfil.
            bodySizeLimit: "26mb",
        },
    },
};

export default nextConfig;
