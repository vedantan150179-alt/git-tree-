import "server-only";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

/**
 * Explicitly opt-in local JSON store for previewing the UI before Supabase
 * credentials are provisioned. Never active on Vercel or when unset.
 */
export function isLocalDevStoreEnabled(): boolean {
  return (
    process.env.VERCEL !== "1" &&
    process.env.GIFT_TREE_LOCAL_STORE === "true" &&
    !isSupabaseConfigured()
  );
}

export class StoreNotConfiguredError extends Error {
  constructor() {
    super(
      "Database is not configured. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.",
    );
    this.name = "StoreNotConfiguredError";
  }
}

export class TreeFullError extends Error {
  constructor() {
    super("This tree already has the maximum number of gifts.");
    this.name = "TreeFullError";
  }
}

export class TreeNotFoundError extends Error {
  constructor() {
    super("Tree not found.");
    this.name = "TreeNotFoundError";
  }
}
