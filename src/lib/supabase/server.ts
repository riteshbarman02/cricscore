import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Service-role client. Server only: it bypasses Row Level Security, so never import it in a client component. */
export function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are missing. Check .env.local");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
