import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Client Supabase public (clé « anon », protégée par les règles RLS).
 * Vaut `null` tant que les variables ne sont pas définies dans `.env.local` :
 * le musée doit alors marcher sans les fonctions en ligne (mur, compteurs).
 */
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null;
