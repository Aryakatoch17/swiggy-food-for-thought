import { NextRequest, NextResponse } from 'next/server';
import { consumePkceEntry, setOAuthSession } from '@/lib/mcp-client';

export async function GET(req: NextRequest) {
  const errorParam = req.nextUrl.searchParams.get('error');
  if (errorParam) {
    return NextResponse.redirect(
      new URL(`/?oauth=error&reason=${encodeURIComponent(errorParam)}`, req.nextUrl.origin)
    );
  }

  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  if (!code || !state) {
    return NextResponse.json({ error: 'Missing authorization code or state' }, { status: 400 });
  }

  const pkce = consumePkceEntry(state);
  if (!pkce) {
    return NextResponse.json({ error: 'Invalid or expired PKCE state' }, { status: 400 });
  }

  try {
    const res = await fetch(pkce.tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${req.nextUrl.origin}/api/mcp/auth/callback`,
        client_id: pkce.clientId,
        code_verifier: pkce.verifier,
      }),
    });

    if (!res.ok) {
      return NextResponse.redirect(
        new URL(`/?oauth=error&reason=token_exchange_${res.status}`, req.nextUrl.origin)
      );
    }

    const data = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };

    setOAuthSession({
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + (data.expires_in ?? 3600) * 1000).toISOString(),
      clientId: pkce.clientId,
      tokenEndpoint: pkce.tokenEndpoint,
    });

    return NextResponse.redirect(new URL('/?oauth=connected', req.nextUrl.origin));
  } catch {
    return NextResponse.redirect(
      new URL('/?oauth=error&reason=oauth_unreachable', req.nextUrl.origin)
    );
  }
}
