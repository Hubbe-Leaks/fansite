import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { FocusModality } from "@/components/FocusModality/FocusModality";
import { SiteFooter } from "@/components/SiteFooter/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader/SiteHeader";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/constants";
import { siteUrl } from "@/lib/seo";
import { services } from "@/lib/services";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";
import "@/styles/tokens.css";
import "@/styles/base.css";

// Fontes servidas pelo próprio site (src/fonts, licenças OFL e Ubuntu Font Licence): sem depender do Google
// na hora de abrir a página. Só o subconjunto latino (cobre o português) e WOFF2, o formato mais leve.

/**
 * Medidas verticais da Ubuntu fixadas: o arquivo informa uma "subida" maior que a das letras, o que empurra o texto
 * ~1 px para baixo em botões e selos. Com subida − descida = altura das maiúsculas (0,693 em), as maiúsculas ficam
 * centradas na linha; a soma (1,14 em) mantém a mesma altura de linha de antes. (O Next exige os valores escritos
 * em cada fonte, sem constante compartilhada; a itálica repete os mesmos números.)
 */

/** Corpo do texto: Ubuntu, arredondada e muito legível em textos longos. */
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

/** Itálico da Ubuntu: usado em poucos lugares, então não é pré-carregado (só baixa quando aparece). */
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

/** Títulos: Montserrat (variável, um arquivo para todos os pesos), geométrica, para dar contraste às manchetes. */
const montserrat = localFont({
    src: "../fonts/montserrat-latin-wght-normal.woff2",
    weight: "100 900",
    style: "normal",
    variable: "--font-montserrat",
    display: "swap",
});

// Padrões de SEO do site. Cada página define o próprio título, descrição e endereço canônico.
export const metadata: Metadata = {
    metadataBase: new URL(siteUrl()),
    title: {
        default: `${SITE_NAME} — o que rola no hotel antes de todo mundo`,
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
        themeColor: theme === "light" ? "#eef3f9" : "#020202",
        colorScheme: theme,
    };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
    const [viewer, cookieStore] = await Promise.all([services.auth.getViewer(), cookies()]);
    const unreadNotifications = viewer ? await services.notifications.unreadCount() : 0;
    const theme = parseTheme(cookieStore.get(THEME_COOKIE)?.value);

    return (
        <html lang="pt-BR" className={`${ubuntu.variable} ${ubuntuItalic.variable} ${montserrat.variable}`} data-theme={theme}>
            <body>
                <FocusModality />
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
