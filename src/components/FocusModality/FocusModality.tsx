"use client";

import { useEffect } from "react";

/**
 * Marca no <html> se a pessoa está navegando pelo teclado (data-modality="keyboard") ou com mouse/toque.
 * Campos de texto: clicar = borda azul (selecionado); chegar pelo Tab = borda laranja (foco do teclado).
 * O navegador trata os dois como :focus-visible em campos de texto, por isso o registro manual.
 */
export function FocusModality() {
    useEffect(() => {
        const root = document.documentElement;
        function onKey(event: KeyboardEvent) {
            if (event.key === "Tab" || event.key.startsWith("Arrow") || event.key === "Escape") {
                root.dataset.modality = "keyboard";
            }
        }
        function onPointer() {
            delete root.dataset.modality;
        }
        document.addEventListener("keydown", onKey, true);
        document.addEventListener("pointerdown", onPointer, true);
        return () => {
            document.removeEventListener("keydown", onKey, true);
            document.removeEventListener("pointerdown", onPointer, true);
        };
    }, []);
    return null;
}
