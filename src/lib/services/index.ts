import "server-only";
import { isSupabaseEnabled } from "@/lib/supabase/env";
import { mockServices } from "./mock";
import { supabaseServices } from "./supabase";
import type { Services } from "./types";

// Ponto único de troca: LEAKS_DATA_SOURCE=supabase (com SUPABASE_URL e SUPABASE_ANON_KEY) usa o banco;
// sem isso, o site roda com os dados de exemplo (mock).
export const services: Services = isSupabaseEnabled() ? supabaseServices : mockServices;

export type * from "./types";
