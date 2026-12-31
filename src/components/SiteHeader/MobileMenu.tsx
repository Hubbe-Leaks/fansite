"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/Icon/Icon";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";
import { CATEGORY_LINE_ICONS } from "@/lib/feed";
import "./mobile-menu.css";

interface MobileMenuProps {
    isStaff: boolean;
}

/**
 * Menu hambúrguer para tablet e celular (< 1200px).
 * No celular as categorias começam recolhidas e abrem pelo botão do título; no tablet ficam sempre abertas.
 * Padrão "disclosure": botão com aria-expanded controla o painel; fecha com Esc, clique fora ou ao navegar.
 */
export function MobileMenu({ isStaff }: MobileMenuProps) {
    const panelId = useId();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const activeCategory = pathname === "/" ? searchParams.get("category") : null;
    const isPollsActive = pathname === "/" && searchParams.get("poll") === "1";
    const [isOpen, setIsOpen] = useState(false);
    const [showCategories, setShowCategories] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);

    const location = `${pathname}?${searchParams.toString()}`;
    const [lastLocation, setLastLocation] = useState(location);
    if (location !== lastLocation) {
        setLastLocation(location);
        setIsOpen(false);
    }

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        panelRef.current?.querySelector<HTMLElement>("a")?.focus();

        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
                buttonRef.current?.focus();
            }
        }
        function handleClickOutside(event: MouseEvent) {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("keydown", handleKey);
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("keydown", handleKey);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isOpen]);

    const mainLinks = [
        { href: "/", label: "Feed", isActive: pathname === "/" || pathname.startsWith("/post") },
        { href: "/calendar", label: "Calendário", isActive: pathname.startsWith("/calendar") },
        { href: "/track", label: "Acompanhar publicação", isActive: pathname.startsWith("/track") },
        { href: "/faq", label: "FAQ", isActive: pathname.startsWith("/faq") },
        ...(isStaff ? [{ href: "/panel", label: "Painel", isActive: pathname.startsWith("/panel") }] : []),
    ];

    const categoryLinks = [
        { key: "all", href: "/", label: "Tudo", isActive: pathname === "/" && !activeCategory && !isPollsActive },
        ...CATEGORIES.filter((category) => category !== "other").map((category) => ({
            key: category,
            href: `/?category=${category}`,
            label: CATEGORY_LABELS[category],
            isActive: !isPollsActive && activeCategory === category,
        })),
        { key: "polls", href: "/?poll=1", label: "Enquetes", isActive: isPollsActive },
        { key: "other", href: "/?category=other", label: CATEGORY_LABELS.other, isActive: !isPollsActive && activeCategory === "other" },
    ];

    return (
        <div className="mobile-menu" ref={rootRef}>
            <button
                ref={buttonRef}
                type="button"
                className={`mobile-menu__toggle${isOpen ? " mobile-menu__toggle--open" : ""}`}
                aria-expanded={isOpen}
                aria-controls={panelId}
                data-tooltip={isOpen ? undefined : "Menu"}
                data-tooltip-position="bottom"
                onClick={() => setIsOpen((value) => !value)}
            >
                <Icon name={isOpen ? "close" : "menu"} />
                <span className="visually-hidden">{isOpen ? "Fechar menu" : "Abrir menu"}</span>
            </button>

            <div ref={panelRef} id={panelId} className="mobile-menu__panel" hidden={!isOpen}>
                <div className="mobile-menu__content">
                    <nav className="mobile-menu__section" aria-labelledby={`${panelId}-main`}>
                        <h2 id={`${panelId}-main`} className="mobile-menu__title">
                            Navegação
                        </h2>
                        <ul className="mobile-menu__list">
                            {mainLinks.map((link) => (
                                <li key={link.href} className="mobile-menu__item">
                                    <Link
                                        className={`mobile-menu__link${link.isActive ? " mobile-menu__link--active" : ""}`}
                                        href={link.href}
                                        aria-current={link.isActive ? "page" : undefined}
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <nav className="mobile-menu__section" aria-labelledby={`${panelId}-categories`}>
                        <h2 id={`${panelId}-categories`} className="mobile-menu__title">
                            <span className="mobile-menu__title-text">Categorias do feed</span>
                            <button
                                type="button"
                                className="mobile-menu__expand"
                                aria-expanded={showCategories}
                                aria-controls={`${panelId}-category-list`}
                                onClick={() => setShowCategories((value) => !value)}
                            >
                                Categorias do feed
                                <Icon name="chevron-down" size={18} className={showCategories ? "mobile-menu__expand-icon mobile-menu__expand-icon--open" : "mobile-menu__expand-icon"} />
                            </button>
                        </h2>
                        <ul
                            id={`${panelId}-category-list`}
                            className={showCategories ? "mobile-menu__list mobile-menu__list--grid" : "mobile-menu__list mobile-menu__list--grid mobile-menu__list--collapsed"}
                        >
                            {categoryLinks.map((link) => (
                                <li key={link.key}>
                                    <Link
                                        className={`mobile-menu__link${link.isActive ? " mobile-menu__link--active" : ""}`}
                                        href={link.href}
                                        aria-current={link.isActive ? "page" : undefined}
                                    >
                                        <Icon name={CATEGORY_LINE_ICONS[link.key] ?? "tag"} size={20} />
                                        <span className="mobile-menu__label">{link.label}</span>
                                        {link.isActive && <Icon name="check" size={18} className="mobile-menu__check" />}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>
            </div>
        </div>
    );
}
