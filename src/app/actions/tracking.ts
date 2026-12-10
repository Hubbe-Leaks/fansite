"use server";

import { services } from "@/lib/services";
import type { TrackingStatus } from "@/types";

export interface TrackState {
    status: TrackingStatus | null;
    error?: string;
}

export async function lookupTracking(_state: TrackState, formData: FormData): Promise<TrackState> {
    const code = String(formData.get("code") ?? "").trim().slice(0, 40);
    if (!code) {
        return { status: null, error: "Digite o código que você recebeu ao publicar." };
    }
    return { status: await services.tracking.getStatus(code) };
}
