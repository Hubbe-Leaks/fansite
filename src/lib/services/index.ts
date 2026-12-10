import "server-only";
import { isSupabaseEnabled } from "@/lib/supabase/env";
import { mockServices } from "./mock";
import { supabaseServices } from "./supabase";
import type { Services } from "./types";

export const services: Services = isSupabaseEnabled() ? supabaseServices : mockServices;

export type * from "./types";
