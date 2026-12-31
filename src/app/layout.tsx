import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { AccessibilityDock } from "@/components/AccessibilityDock/AccessibilityDock";
import { BottomBar } from "@/components/BottomBar/BottomBar";
import { FocusModality } from "@/components/FocusModality/FocusModality";
import { SiteFooter } from "@/components/SiteFooter/SiteFooter";
import { ToastProvider } from "@/components/Toast/ToastProvider";
import { SiteHeader } from "@/components/SiteHeader/SiteHeader";
import { TechStack } from "@/components/TechStack/TechStack";
import { SuspensionBanner } from "@/components/SuspensionBanner/SuspensionBanner";
import { parseAccessibilityPrefs } from "@/lib/accessibility";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/constants";
import { siteUrl } from "@/lib/seo";
import { services } from "@/lib/services";
import { parseLanguage, TRANSLATE_COOKIE } from "@/lib/language";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";
import "@/styles/tokens.css";
import "@/styles/base.css";

const ubuntu = localFont({
    declarations: [
        { prop: "ascent-override", value: "91.65%" },
        { prop: "descent-override", value: "22.35%" },
        { prop: "line-gap-override", value: "0%" },
    ],
    src: [
        { path: "../fonts/ubuntu-latin-400-normal.woff2", weight: "400", style: "normal" },
        { path: "../fonts/ubuntu-latin-700-normal.woff2", weight: "700", style: "normal" },
    ],
    variable: "--font-ubuntu",
    display: "swap",
});

const ubuntuItalic = localFont({
    declarations: [
        { prop: "ascent-override", value: "91.65%" },
        { prop: "descent-override", value: "22.35%" },
        { prop: "line-gap-override", value: "0%" },
    ],
    src: "../fonts/ubuntu-latin-400-italic.woff2",
    weight: "400",
    style: "italic",
    variable: "--font-ubuntu-italic",
    display: "swap",
    preload: false,
});

export const metadata: Metadata = {
    metadataBase: new URL(siteUrl()),
    title: {
        default: `${SITE_NAME}: fansite oficial do Hotel Habbug`,
        template: `%s · ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    keywords: ["hotel", "notícias do hotel", "raros", "mobis", "eventos", "leaks", "fansite"],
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
        themeColor: theme === "light" ? "#efefed" : "#020202",
        colorScheme: theme,
    };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
    const [viewer, cookieStore] = await Promise.all([services.auth.getViewer(), cookies()]);
    const unreadNotifications = viewer ? await services.notifications.unreadCount() : 0;
    const theme = parseTheme(cookieStore.get(THEME_COOKIE)?.value);
    const language = parseLanguage(cookieStore.get(TRANSLATE_COOKIE)?.value);
    const accessibility = parseAccessibilityPrefs((name) => cookieStore.get(name)?.value);

    return (
        <html
            lang="pt-BR"
            className={`${ubuntu.variable} ${ubuntuItalic.variable}`}
            data-theme={theme}
            data-contrast={accessibility.highContrast ? "high" : undefined}
            data-grayscale={accessibility.grayscale ? "on" : undefined}
        >
            <body>
                <ToastProvider>
                    <FocusModality />
                    <a className="skip-link" href="#main-content">
                        Pular para o conteúdo
                    </a>
                    <SiteHeader viewer={viewer} theme={theme} language={language} unreadNotifications={unreadNotifications} />
                    {viewer?.suspendedUntil && <SuspensionBanner until={viewer.suspendedUntil} />}
                    <main id="main-content" className="site-main" tabIndex={-1}>
                        {children}
                    </main>
                    <TechStack />
                    <SiteFooter />
                    <BottomBar viewer={viewer} unreadNotifications={unreadNotifications} />
                    <AccessibilityDock initialPrefs={accessibility} />
                </ToastProvider>
            </body>
        </html>
    );
}
