import type { Metadata, Viewport } from "next";
import { Ubuntu } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader/SiteHeader";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/constants";
import { siteUrl } from "@/lib/seo";
import { services } from "@/lib/services";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";
import "@/styles/tokens.css";
import "@/styles/base.css";

const ubuntu = Ubuntu({
    weight: ["400", "700"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-ubuntu",
});

// Padrões de SEO do site. Cada página define o próprio título, descrição e endereço canônico.
export const metadata: Metadata = {
    metadataBase: new URL(siteUrl()),
    title: {
        default: `${SITE_NAME} — o que rola no Hubbe Hotel antes de todo mundo`,
        template: `%s · ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    keywords: ["Hubbe Hotel", "Hubbe", "notícias Hubbe", "raros Hubbe", "eventos Hubbe", "leaks", "fansite"],
    category: "games",
    formatDetection: { telephone: false, email: false, address: false },
    robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    },
    openGraph: {
        siteName: SITE_NAME,
        locale: "pt_BR",
        type: "website",
    },
    twitter: { card: "summary_large_image" },
};

export async function generateViewport(): Promise<Viewport> {
    const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
    return {
        themeColor: theme === "light" ? "#eef3f9" : "#020202",
        colorScheme: theme,
    };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
    const [viewer, cookieStore] = await Promise.all([services.auth.getViewer(), cookies()]);
    const unreadNotifications = viewer ? await services.notifications.unreadCount() : 0;
    const theme = parseTheme(cookieStore.get(THEME_COOKIE)?.value);

    return (
        <html lang="pt-BR" className={ubuntu.variable} data-theme={theme}>
            <body>
                <a className="skip-link" href="#main-content">
                    Pular para o conteúdo
                </a>
                <SiteHeader viewer={viewer} theme={theme} unreadNotifications={unreadNotifications} />
                <main id="main-content" className="site-main" tabIndex={-1}>
                    {children}
                </main>
                <SiteFooter />
            </body>
        </html>
    );
}
