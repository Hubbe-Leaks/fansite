import type { NextConfig } from "next";

const supabaseOrigin = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : "";
const isDev = process.env.NODE_ENV === "development";

const googleTranslate = "https://translate.google.com https://translate.googleapis.com https://translate-pa.googleapis.com https://www.gstatic.com";

/**
 * Política de segurança do conteúdo: só carrega script, estilo, imagem e conexão do próprio site, imagens do Storage
 * e o Google Tradutor (que só é baixado quando a pessoa escolhe PT-PT ou EN no cabeçalho).
 */
function contentSecurityPolicy(): string {
    return [
        "default-src 'self'",
        `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${googleTranslate}`,
        `style-src 'self' 'unsafe-inline' ${googleTranslate}`,
        `img-src 'self' data: blob: ${supabaseOrigin} ${googleTranslate} https://www.google.com`.trim(),
        "font-src 'self' data:",
        `connect-src 'self' ${googleTranslate}`,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
        ...(supabaseOrigin.startsWith("https://") ? ["upgrade-insecure-requests"] : []),
    ].join("; ");
}

const nextConfig: NextConfig = {
    async headers() {
        return [
            {
                source: "/:path*",
                headers: [
                    { key: "Content-Security-Policy", value: contentSecurityPolicy() },
                    { key: "X-Content-Type-Options", value: "nosniff" },
                    { key: "X-Frame-Options", value: "DENY" },
                    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
                ],
            },
        ];
    },
    // Regras e anonimato agora fazem parte da página Infos e FAQ (links antigos continuam funcionando).
    async redirects() {
        return [
            { source: "/rules", destination: "/faq?topic=rules", permanent: true },
            { source: "/anonymity", destination: "/faq?topic=anonymity", permanent: true },
        ];
    },
    images: {
        formats: ["image/avif", "image/webp"],
        localPatterns: [
            { pathname: "/brand/**", search: "" },
            { pathname: "/api/post-images/**", search: "" },
            { pathname: "/api/mock-media/**", search: "" },
        ],
    },
    experimental: {
        serverActions: {
            bodySizeLimit: "26mb",
        },
    },
};

export default nextConfig;
