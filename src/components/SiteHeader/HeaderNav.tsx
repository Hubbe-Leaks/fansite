"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface HeaderNavProps {
    isStaff: boolean;
}

/** Navegação principal, alinhada à direita junto das ações. Marca a página atual (aria-current), para o usuário saber onde está. */
export function HeaderNav({ isStaff }: HeaderNavProps) {
    const pathname = usePathname();
    const links = [
        { href: "/", label: "Feed", isActive: pathname === "/" || pathname.startsWith("/post") },
        { href: "/calendar", label: "Calendário", isActive: pathname.startsWith("/calendar") },
        { href: "/track", label: "Acompanhar publicação", isActive: pathname.startsWith("/track") },
        { href: "/faq", label: "FAQ", isActive: pathname.startsWith("/faq") },
        ...(isStaff ? [{ href: "/panel", label: "Painel", isActive: pathname.startsWith("/panel") }] : []),
    ];

    return (
        <nav className="site-header__nav" aria-label="Principal">
            <ul className="site-header__menu">
                {links.map((link) => (
                    <li key={link.href}>
                        <Link
                            className={`site-header__link${link.isActive ? " site-header__link--active" : ""}`}
                            href={link.href}
                            aria-current={link.isActive ? "page" : undefined}
                        >
                            {link.label}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
