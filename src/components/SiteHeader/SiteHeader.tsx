import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/Button/Button";
import { LanguageSwitcher } from "@/components/LanguageSwitcher/LanguageSwitcher";
import { NotificationBell } from "@/components/NotificationBell/NotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle/ThemeToggle";
import type { LanguageCode } from "@/lib/language";
import type { Theme } from "@/lib/theme";
import type { Viewer } from "@/types";
import { HeaderNav } from "./HeaderNav";
import { MobileMenu } from "./MobileMenu";
import { UserMenu } from "./UserMenu";
import "./site-header.css";

interface SiteHeaderProps {
    viewer: Viewer | null;
    theme: Theme;
    language: LanguageCode;
    unreadNotifications?: number;
}

export function SiteHeader({ viewer, theme, language, unreadNotifications = 0 }: SiteHeaderProps) {
    const isStaff = viewer?.role === "editor" || viewer?.role === "admin";

    return (
        <header className="site-header">
            <div className="site-header__container">
                <Link href="/" className="site-header__brand" aria-label="Leaks, página inicial">
                    {/* eslint-disable-next-line @next/next/no-img-element -- já otimizado em WebP por scripts/optimize-brand.mjs */}
                    <img
                        className="site-header__logo"
                        src="/brand/icon-64.webp"
                        srcSet="/brand/icon-64.webp 1x, /brand/icon-128.webp 2x"
                        width={48}
                        height={48}
                        alt=""
                        decoding="async"
                    />
                </Link>

                <HeaderNav isStaff={isStaff} />

                <div className="site-header__actions">
                    <ThemeToggle initialTheme={theme} />
                    {viewer && (
                        <span className="site-header__bell">
                            <NotificationBell unread={unreadNotifications} />
                        </span>
                    )}
                    {viewer ? (
                        <UserMenu viewer={viewer} />
                    ) : (
                        <Button href="/login" variant="primary" size="small">
                            Entrar
                        </Button>
                    )}
                    <LanguageSwitcher initialLanguage={language} />
                    <Suspense fallback={null}>
                        <MobileMenu isStaff={isStaff} />
                    </Suspense>
                </div>
            </div>
        </header>
    );
}
