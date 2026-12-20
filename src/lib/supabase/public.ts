import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { StoreNotConfiguredError } from "./config";

function noStoreFetch(input: RequestInfo | URL, init?: RequestInit) {
  return fetch(input, { ...init, cache: "no-store" });
}

/**
 * Public (anon key) Supabase client. Used for reading RLS-protected resources
 * such as gift_messages so Postgres enforces unlock_at <= now() independently
 * of application checks.
 */
export function createPublicSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    throw new StoreNotConfiguredError();
  }

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: noStoreFetch,
    },
  });
}
