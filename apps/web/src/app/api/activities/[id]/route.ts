import { NextResponse } from 'next/server';
import { supabase } from '../../../../lib/supabase.js';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const { data: activity, error } = await supabase
    .from('activities')
    .select('*, athletes(name, weight_kg, ftp)')
    .eq('id', id)
    .single();

  if (error || !activity) {
    return NextResponse.json({ error: 'Activity not found' }, { status: 404 });
  }

  // Fetch samples separately (large payload, only on detail)
  const { data: sampleRow } = await supabase
    .from('activity_samples')
    .select('samples')
    .eq('activity_id', id)
    .single();

  return NextResponse.json({
    ...activity,
    samples: sampleRow?.samples ?? null,
  });
}
