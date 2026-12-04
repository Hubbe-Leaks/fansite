"use client";

import { useEffect, useRef } from "react";
import { markNotificationRead } from "@/app/actions/notifications";

/** Marca o aviso como lido ao abrir a página (sem alterar nada durante a renderização no servidor). */
export function MarkAsRead({ id }: { id: string }) {
    const done = useRef(false);
    useEffect(() => {
        if (!done.current) {
            done.current = true;
            void markNotificationRead(id);
        }
    }, [id]);
    return null;
}
