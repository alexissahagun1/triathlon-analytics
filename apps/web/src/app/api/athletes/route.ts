import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase.js';

export async function GET() {
  const { data: athletes, error } = await supabase
    .from('athletes')
    .select('*, teams(name)')
    .order('name');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(athletes);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, weight_kg, ftp, cp, w_prime, max_hr, lthr, resting_hr, vo2max, team_id } = body;

    if (!name || !team_id) {
      return NextResponse.json(
        { error: 'name and team_id are required' },
        { status: 400 },
      );
    }

    // Verify team exists
    const { data: team } = await supabase
      .from('teams')
      .select('id')
      .eq('id', team_id)
      .single();

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    const { data: athlete, error } = await supabase
      .from('athletes')
      .insert({
        name,
        email,
        weight_kg: weight_kg ?? 70,
        ftp, cp, w_prime, max_hr, lthr, resting_hr, vo2max,
        team_id,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(athlete, { status: 201 });
  } catch (err) {
    console.error('Create athlete error:', err);
    return NextResponse.json(
      { error: 'Failed to create athlete', details: String(err) },
      { status: 500 },
    );
  }
}
