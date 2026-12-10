import "server-only";
import { redirect } from "next/navigation";
import { services } from "@/lib/services";
import type { Viewer } from "@/types";

/** Confere se quem abriu o painel é da equipe (editor ou admin) e devolve a pessoa; senão, manda para o login ou para o início. */
export async function requireStaff(): Promise<Viewer> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        redirect("/login?redirectTo=/panel");
    }
    if (viewer.role !== "editor" && viewer.role !== "admin") {
        redirect("/");
    }
    return viewer;
}
