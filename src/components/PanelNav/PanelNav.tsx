"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { markLogSeen } from "@/app/actions/panel";
import { Icon, type IconName } from "@/components/Icon/Icon";
import type { PanelCounts } from "@/types";
import "./panel-nav.css";

const LINKS: { href: string; label: string; icon: IconName; ownerOnly: boolean; count?: keyof PanelCounts; countLabel?: string }[] = [
    { href: "/panel", label: "Fila de publicações", icon: "inbox", ownerOnly: false, count: "queue", countLabel: "esperando decisão" },
    { href: "/panel/leaks", label: "Posts LEAK", icon: "sparkle", ownerOnly: true },
    { href: "/panel/reports", label: "Denúncias", icon: "flag", ownerOnly: false, count: "reports", countLabel: "denúncias pendentes" },
    { href: "/panel/sanctions", label: "Punições", icon: "shield", ownerOnly: false },
    { href: "/panel/team", label: "Equipe", icon: "people", ownerOnly: true },
    { href: "/panel/log", label: "Registro", icon: "clock", ownerOnly: false, count: "log", countLabel: "ações novas da equipe" },
    { href: "/panel/guide", label: "Guia do painel", icon: "info", ownerOnly: false },
];

/**
 * Menu do painel (lateral no desktop, rolagem horizontal no celular) com contagem de pendências.
 * No celular, centraliza a aba aberta na faixa rolável para ela não ficar escondida.
 */
export function PanelNav({ isOwner, counts }: { isOwner: boolean; counts: PanelCounts }) {
    const pathname = usePathname();
    const isOnLog = pathname === "/panel/log";
    const listRef = useRef<HTMLUListElement>(null);

    useEffect(() => {
        const list = listRef.current;
        const active = list?.querySelector<HTMLElement>("[aria-current='page']");
        if (list && active && list.scrollWidth > list.clientWidth) {
            list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
        }
    }, [pathname]);

    useEffect(() => {
        if (isOnLog) {
            markLogSeen();
        }
    }, [isOnLog]);

    return (
        <nav className="panel-nav" aria-label="Seções do painel">
            <ul ref={listRef} className="panel-nav__list">
                {LINKS.filter((link) => isOwner || !link.ownerOnly).map((link) => {
                    const isActive = pathname === link.href;
                    const value = link.count && !(link.count === "log" && isOnLog) ? counts[link.count] : 0;
                    return (
                        <li key={link.href}>
                            <Link
                                className={`panel-nav__link${isActive ? " panel-nav__link--active" : ""}`}
                                href={link.href}
                                aria-current={isActive ? "page" : undefined}
                            >
                                <Icon name={link.icon} size={20} className="panel-nav__icon" />
                                <span className="panel-nav__label">{link.label}</span>
                                {value > 0 && (
                                    <span className="panel-nav__badge">
                                        <span aria-hidden="true">{value > 99 ? "99+" : value}</span>
                                        <span className="visually-hidden">
                                            {" "}
                                            ({value} {link.countLabel})
                                        </span>
                                    </span>
                                )}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
