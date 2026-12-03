import "server-only";
import { mockServices } from "./mock";
import type { Services } from "./types";

// Ponto único de troca: quando o Supabase estiver pronto, exporte aqui a implementação real
// (ex.: `supabaseServices` em ./supabase.ts) mantendo as mesmas interfaces.
export const services: Services = mockServices;

export type * from "./types";
