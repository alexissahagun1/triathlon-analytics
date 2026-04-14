import { createClient } from '@supabase/supabase-js';

// Admin client — bypasses RLS. Only use server-side for admin operations.
export function createAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}
