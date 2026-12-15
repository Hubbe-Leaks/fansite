"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon/Icon";
import { THEME_COOKIE, type Theme } from "@/lib/theme";
import "./theme-toggle.css";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Alterna entre modo escuro e claro. A escolha fica num cookie para o servidor já renderizar o tema certo. */
export function ThemeToggle({ initialTheme }: { initialTheme: Theme }) {
    const [theme, setTheme] = useState<Theme>(initialTheme);
    const next: Theme = theme === "dark" ? "light" : "dark";
    const label = next === "light" ? "Ativar modo claro" : "Ativar modo escuro";

    function toggle() {
        document.documentElement.dataset.theme = next;
        document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "light" ? "#eef3f9" : "#020202");
        setTheme(next);
    }

    return (
        <button type="button" className="theme-toggle" onClick={toggle} aria-label={label} data-tooltip={label} data-tooltip-position="bottom">
            <Icon name={next === "light" ? "sun" : "moon"} />
        </button>
    );
}
