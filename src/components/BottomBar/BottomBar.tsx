"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "@/components/Avatar/Avatar";
import { Icon, type IconName } from "@/components/Icon/Icon";
import { NotificationBell } from "@/components/NotificationBell/NotificationBell";
import type { Viewer } from "@/types";
import "./bottom-bar.css";

interface BottomBarProps {
    viewer: Viewer | null;
    unreadNotifications: number;
}

interface BarLink {
    href: string;
    label: string;
    icon: IconName;
    isActive: boolean;
}

/** Link da barra: ícone em cima, nome embaixo; o item da página atual muda só a cor do texto e do ícone. */
function BarItem({ link }: { link: BarLink }) {
    return (
        <li className="bottom-bar__item">
            <Link
                className={link.isActive ? "bottom-bar__link bottom-bar__link--active" : "bottom-bar__link"}
                href={link.href}
                aria-current={link.isActive ? "page" : undefined}
            >
                <Icon name={link.icon} size={22} />
                <span className="bottom-bar__label">{link.label}</span>
            </Link>
        </li>
    );
}

/**
 * Barra fixa no rodapé do celular, como a barra de ferramentas do hotel: Feed, Calendário, Publicar,
 * Notificações e Perfil (ou FAQ e Entrar, sem login). Some a partir de 768px, onde o cabeçalho mostra tudo.
 */
export function BottomBar({ viewer, unreadNotifications }: BottomBarProps) {
    const pathname = usePathname();
    const profileHref = viewer ? `/profile/${encodeURIComponent(viewer.nickname)}` : "/login";
    const isProfile = viewer ? pathname === profileHref : pathname === "/login";

    return (
        <>
            <div className="bottom-bar__spacer" aria-hidden="true" />
            <nav className="bottom-bar" aria-label="Atalhos">
                <ul className="bottom-bar__list">
                    <BarItem link={{ href: "/", label: "Feed", icon: "home", isActive: pathname === "/" || pathname.startsWith("/post") }} />
                    <BarItem link={{ href: "/calendar", label: "Calendário", icon: "calendar", isActive: pathname.startsWith("/calendar") }} />
                    <li className="bottom-bar__item">
                        <Link className="bottom-bar__link bottom-bar__link--publish" href="/#composer">
                            <span className="bottom-bar__publish-icon">
                                <Icon name="edit" size={20} />
                            </span>
                            <span className="bottom-bar__label">Publicar</span>
                        </Link>
                    </li>
                    {viewer ? (
                        <li className="bottom-bar__item">
                            <NotificationBell unread={unreadNotifications} variant="bar" />
                        </li>
                    ) : (
                        <BarItem link={{ href: "/faq", label: "FAQ", icon: "info", isActive: pathname.startsWith("/faq") }} />
                    )}
                    <li className="bottom-bar__item">
                        <Link
                            className={isProfile ? "bottom-bar__link bottom-bar__link--active" : "bottom-bar__link"}
                            href={profileHref}
                            aria-current={isProfile ? "page" : undefined}
                        >
                            {viewer ? (
                                <span className="bottom-bar__avatar">
                                    <Avatar nickname={viewer.nickname} color={viewer.nickColor} paint={viewer.nickPaint} imageUrl={viewer.avatarUrl} />
                                </span>
                            ) : (
                                <Icon name="user" size={22} />
                            )}
                            <span className="bottom-bar__label">{viewer ? "Perfil" : "Entrar"}</span>
                        </Link>
                    </li>
                </ul>
            </nav>
        </>
    );
}
