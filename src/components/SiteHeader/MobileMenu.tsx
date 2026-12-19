"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/Icon/Icon";
import { PixelIcon } from "@/components/PixelIcon/PixelIcon";
import { CATEGORY_IMAGES } from "@/lib/categoryImages";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";
import "./mobile-menu.css";

interface MobileMenuProps {
    isStaff: boolean;
}

/**
 * Menu hambúrguer para tablet e celular (< 1200px).
 * Padrão "disclosure": botão com aria-expanded controla o painel; fecha com Esc, clique fora ou ao navegar.
 */
export function MobileMenu({ isStaff }: MobileMenuProps) {
    const panelId = useId();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const activeCategory = pathname === "/" ? searchParams.get("category") : null;
    const [isOpen, setIsOpen] = useState(false);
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
        { href: "/", label: "Feed", isActive: pathname === "/" || pathname.startsWith("/post"), inBottomBar: true },
        { href: "/calendar", label: "Calendário", isActive: pathname.startsWith("/calendar"), inBottomBar: true },
        { href: "/track", label: "Acompanhar publicação", isActive: pathname.startsWith("/track"), inBottomBar: false },
        { href: "/faq", label: "FAQ", isActive: pathname.startsWith("/faq"), inBottomBar: false },
        ...(isStaff ? [{ href: "/panel", label: "Painel", isActive: pathname.startsWith("/panel"), inBottomBar: false }] : []),
    ];

    const categoryLinks = [
        { key: "all", href: "/", label: "Todas as categorias", image: CATEGORY_IMAGES.all, isActive: pathname === "/" && !activeCategory },
        ...CATEGORIES.map((category) => ({
            key: category,
            href: `/?category=${category}`,
            label: CATEGORY_LABELS[category],
            image: CATEGORY_IMAGES[category],
            isActive: activeCategory === category,
        })),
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
                                <li key={link.href} className={link.inBottomBar ? "mobile-menu__item mobile-menu__item--in-bar" : "mobile-menu__item"}>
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
                            Categorias do feed
                        </h2>
                        <ul className="mobile-menu__list mobile-menu__list--grid">
                            {categoryLinks.map((link) => (
                                <li key={link.key}>
                                    <Link
                                        className={`mobile-menu__link${link.isActive ? " mobile-menu__link--active" : ""}`}
                                        href={link.href}
                                        aria-current={link.isActive ? "page" : undefined}
                                    >
                                        <PixelIcon src={link.image} size={24} />
                                        {link.label}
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
