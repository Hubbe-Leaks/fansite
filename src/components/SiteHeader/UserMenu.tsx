"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { Avatar } from "@/components/Avatar/Avatar";
import { Icon } from "@/components/Icon/Icon";
import { NickName } from "@/components/NickName/NickName";
import type { Viewer } from "@/types";
import "./user-menu.css";

interface UserMenuProps {
    viewer: Viewer;
}

/**
 * Menu da conta no cabeçalho: o avatar abre as opções Ver perfil, Em análise, Configurações e Sair.
 * Padrão "disclosure": fecha com Esc, clique fora ou ao navegar; o foco volta para o avatar.
 */
export function UserMenu({ viewer }: UserMenuProps) {
    const panelId = useId();
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const profileHref = `/profile/${encodeURIComponent(viewer.nickname)}`;

    const [lastPath, setLastPath] = useState(pathname);
    if (pathname !== lastPath) {
        setLastPath(pathname);
        setIsOpen(false);
    }

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();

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

    return (
        <div className="user-menu" ref={rootRef}>
            <button
                ref={buttonRef}
                type="button"
                className={`user-menu__toggle${isOpen ? " user-menu__toggle--open" : ""}`}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setIsOpen((value) => !value)}
            >
                <Avatar nickname={viewer.nickname} color={viewer.nickColor} paint={viewer.nickPaint} imageUrl={viewer.avatarUrl} />
                <span className="visually-hidden">Menu da conta de @{viewer.nickname}</span>
            </button>

            <div ref={panelRef} id={panelId} className="user-menu__panel" hidden={!isOpen}>
                <div className="user-menu__bar">
                    <span className="user-menu__bar-title">Minha conta</span>
                    <button
                        type="button"
                        className="user-menu__close"
                        onClick={() => {
                            setIsOpen(false);
                            buttonRef.current?.focus();
                        }}
                        aria-label="Fechar menu da conta"
                    >
                        <Icon name="close" size={18} />
                    </button>
                </div>
                <div className="user-menu__identity">
                    <span className="user-menu__label">Conectado como</span>
                    <NickName nickname={viewer.nickname} color={viewer.nickColor} paint={viewer.nickPaint} role={viewer.role} />
                </div>
                <ul className="user-menu__list">
                    <li>
                        <Link
                            className="user-menu__item"
                            href={profileHref}
                            aria-current={pathname === profileHref ? "page" : undefined}
                        >
                            <Icon name="user" size={18} />
                            Ver perfil
                        </Link>
                    </li>
                    <li>
                        <Link className="user-menu__item" href={`${profileHref}#em-analise`}>
                            <Icon name="clock" size={18} />
                            Em análise
                        </Link>
                    </li>
                    <li>
                        <Link className="user-menu__item" href="/settings" aria-current={pathname === "/settings" ? "page" : undefined}>
                            <Icon name="edit" size={18} />
                            Configurações
                        </Link>
                    </li>
                    <li className="user-menu__separator" role="presentation" />
                    <li>
                        <form action={logout}>
                            <button type="submit" className="user-menu__item user-menu__item--danger">
                                <Icon name="close" size={18} />
                                Sair
                            </button>
                        </form>
                    </li>
                </ul>
            </div>
        </div>
    );
}
