import { NextResponse } from 'next/server';

/**
 * Garmin Connect OAuth flow — scaffold.
 *
 * Garmin Health API uses OAuth 1.0a:
 *   1. GET /api/auth/garmin/authorize → redirect to Garmin authorization URL
 *   2. GET /api/auth/garmin/callback  → exchange token, store in athlete record
 *
 * Required Garmin Health API endpoints:
 *   - POST https://connectapi.garmin.com/oauth-service/oauth/request_token
 *   - GET  https://connect.garmin.com/oauthConfirm (user authorization)
 *   - POST https://connectapi.garmin.com/oauth-service/oauth/access_token
 *   - GET  https://apis.garmin.com/wellness-api/rest/activities (activity summaries)
 *   - GET  https://apis.garmin.com/wellness-api/rest/activityDetails (activity details)
 *
 * Environment variables needed:
 *   GARMIN_CONSUMER_KEY
 *   GARMIN_CONSUMER_SECRET
 *   GARMIN_CALLBACK_URL
 */

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ garmin: string[] }> },
) {
  const { garmin } = await params;
  const action = garmin[0];

  if (action === 'authorize') {
    // TODO: Implement OAuth 1.0a request token flow
    return NextResponse.json({
      message: 'Garmin OAuth not yet implemented',
      step: 'authorize',
      todo: 'Request OAuth token from Garmin and redirect user',
    }, { status: 501 });
  }

  if (action === 'callback') {
    // TODO: Exchange verifier for access token, store in athlete record
    return NextResponse.json({
      message: 'Garmin OAuth callback not yet implemented',
      step: 'callback',
      todo: 'Exchange verifier for access token and store in DB',
    }, { status: 501 });
  }

  return NextResponse.json({ error: 'Unknown garmin auth action' }, { status: 404 });
}

/**
 * Garmin sync service stub — pull activities for a connected athlete.
 * Would be called by a cron job or webhook handler.
 */
export async function syncGarminActivities(_athleteId: string): Promise<void> {
  // TODO: Implement activity sync
  // 1. Fetch athlete's Garmin tokens from DB
  // 2. Call Garmin activity list API
  // 3. For each new activity, download FIT file
  // 4. Parse and analyze using engine
  // 5. Store in Activity table
  throw new Error('Garmin sync not yet implemented');
}
