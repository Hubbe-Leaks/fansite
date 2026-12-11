"use server";

import { cookies } from "next/headers";
import { LOG_SEEN_COOKIE } from "@/lib/panel";

/** Guarda quando a pessoa da equipe abriu o Registro pela última vez (zera a bolinha de ações novas). */
export async function markLogSeen() {
    const store = await cookies();
    store.set(LOG_SEEN_COOKIE, new Date().toISOString(), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/panel",
        maxAge: 60 * 60 * 24 * 90,
    });
}
