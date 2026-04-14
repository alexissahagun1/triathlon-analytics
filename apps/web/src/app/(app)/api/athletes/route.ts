import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';

export async function GET() {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { data: athletes, error } = await auth.supabase
    .from('athletes')
    .select('*, teams(name)')
    .order('name');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(athletes);
}

// POST /api/athletes removed — athlete creation is now handled by the
// auth.users signup trigger (handle_new_user). No INSERT RLS policy exists
// on the athletes table by design.
