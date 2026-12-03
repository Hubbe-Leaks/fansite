"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/types";
import "./panel-nav.css";

const LINKS = [
    { href: "/panel", label: "Fila de publicações" },
    { href: "/panel/leaks", label: "Posts LEAK" },
    { href: "/panel/reports", label: "Denúncias" },
    { href: "/panel/log", label: "Registro" },
];

export function PanelNav({ role }: { role: Role }) {
    const pathname = usePathname();

    return (
        <nav className="panel-nav" aria-label="Seções do painel">
            <ul className="panel-nav__list">
                {LINKS.map((link) => {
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
            <p className="panel-nav__role">Você está como {role === "admin" ? "Admin" : "Editor"}.</p>
        </nav>
    );
}
