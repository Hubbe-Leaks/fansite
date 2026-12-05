"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/types";
import "./panel-nav.css";

// "Posts LEAK" e "Equipe" são só da conta oficial Leaks; os demais admins moderam.
const LINKS = [
    { href: "/panel", label: "Fila de publicações", ownerOnly: false },
    { href: "/panel/leaks", label: "Posts LEAK", ownerOnly: true },
    { href: "/panel/reports", label: "Denúncias", ownerOnly: false },
    { href: "/panel/team", label: "Equipe", ownerOnly: true },
    { href: "/panel/log", label: "Registro", ownerOnly: false },
];

export function PanelNav({ role, isOwner }: { role: Role; isOwner: boolean }) {
    const pathname = usePathname();
    const roleLabel = isOwner ? "Conta oficial Leaks" : role === "admin" ? "Admin" : "Editor";

    return (
        <nav className="panel-nav" aria-label="Seções do painel">
            <ul className="panel-nav__list">
                {LINKS.filter((link) => isOwner || !link.ownerOnly).map((link) => {
                    const isActive = pathname === link.href;
                    return (
                        <li key={link.href}>
                            <Link
                                className={`panel-nav__link${isActive ? " panel-nav__link--active" : ""}`}
                                href={link.href}
                                aria-current={isActive ? "page" : undefined}
                            >
                                {link.label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
            <p className="panel-nav__role">Você está como {roleLabel}.</p>
        </nav>
    );
}
