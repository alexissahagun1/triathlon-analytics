import { NextResponse } from 'next/server';
import { getAuthContext, isAuthError } from '@/lib/supabase/auth';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  const { id } = await params;

  const { data: activity, error } = await auth.supabase
    .from('activities')
    .select('*, athletes(name, weight_kg, ftp)')
    .eq('id', id)
    .single();

  if (error || !activity) {
    return NextResponse.json({ error: 'Activity not found' }, { status: 404 });
  }

  const { data: sampleRow } = await auth.supabase
    .from('activity_samples')
    .select('samples')
    .eq('activity_id', id)
    .single();

  return NextResponse.json({
    ...activity,
    samples: sampleRow?.samples ?? null,
  });
}
