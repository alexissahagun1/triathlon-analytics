import { createClient } from '@supabase/supabase-js';

// Service role client — server-side only, bypasses RLS
// Used for: webhooks, background jobs, admin operations
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

/** @deprecated Use createAdminClient instead */
export const createAdmin = createAdminClient;
