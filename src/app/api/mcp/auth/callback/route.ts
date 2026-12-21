import { NextRequest, NextResponse } from 'next/server';
import { consumePkceVerifier, setOAuthSession } from '@/lib/mcp-client';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  if (!code || !state) return NextResponse.json({ error: 'Missing code or state' }, { status: 400 });
  const verifier = consumePkceVerifier(state);
  if (!verifier) return NextResponse.json({ error: 'Invalid PKCE state' }, { status: 400 });
  try {
    const res = await fetch(process.env.SWIGGY_OAUTH_TOKEN_URL || 'https://mcp.swiggy.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${req.nextUrl.origin}/api/mcp/auth/callback`,
        client_id: process.env.SWIGGY_OAUTH_CLIENT_ID || 'campusloop-waves-demo',
        code_verifier: verifier,
      }),
    });
    if (!res.ok) return NextResponse.json({ error: 'Token exchange failed' }, { status: 502 });
    const data = (await res.json()) as { access_token: string; expires_in?: number };
    setOAuthSession({
      accessToken: data.access_token,
      expiresAt: new Date(Date.now() + (data.expires_in ?? 3600) * 1000).toISOString(),
    });
    return NextResponse.redirect(new URL('/?oauth=connected', req.nextUrl.origin));
  } catch {
    return NextResponse.json({ error: 'OAuth server unreachable' }, { status: 502 });
  }
}
