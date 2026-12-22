import { NextRequest, NextResponse } from 'next/server';
import { buildOAuthAuthorizeUrl } from '@/lib/mcp-client';

export async function GET(req: NextRequest) {
  try {
    const origin = req.nextUrl.origin || 'http://localhost:3000';
    const url = await buildOAuthAuthorizeUrl(origin);
    return NextResponse.redirect(url);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to start OAuth flow.' },
      { status: 502 }
    );
  }
}
