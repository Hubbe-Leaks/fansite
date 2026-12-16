"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { markLogSeen } from "@/app/actions/panel";
import type { PanelCounts, Role } from "@/types";
import "./panel-nav.css";

const LINKS: { href: string; label: string; ownerOnly: boolean; count?: keyof PanelCounts; countLabel?: string }[] = [
    { href: "/panel", label: "Fila de publicações", ownerOnly: false, count: "queue", countLabel: "esperando decisão" },
    { href: "/panel/leaks", label: "Posts LEAK", ownerOnly: true },
    { href: "/panel/reports", label: "Denúncias", ownerOnly: false, count: "reports", countLabel: "denúncias pendentes" },
    { href: "/panel/sanctions", label: "Punições", ownerOnly: false },
    { href: "/panel/team", label: "Equipe", ownerOnly: true },
    { href: "/panel/log", label: "Registro", ownerOnly: false, count: "log", countLabel: "ações novas da equipe" },
];

/** Abas do painel com bolinha de pendências (fila, denúncias e ações novas no registro). */
export function PanelNav({ role, isOwner, counts }: { role: Role; isOwner: boolean; counts: PanelCounts }) {
    const pathname = usePathname();
    const isOnLog = pathname === "/panel/log";

    useEffect(() => {
        if (isOnLog) {
            markLogSeen();
        }
    }, [isOnLog]);
    const roleLabel = isOwner ? "Conta oficial Leaks" : role === "admin" ? "Admin" : "Editor";

    return (
        <nav className="panel-nav" aria-label="Seções do painel">
            <ul className="panel-nav__list">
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
                                {link.label}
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
            <p className="panel-nav__role">Você está como {roleLabel}.</p>
        </nav>
    );
}
