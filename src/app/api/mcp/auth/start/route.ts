import { NextRequest, NextResponse } from 'next/server';
import { buildOAuthAuthorizeUrl } from '@/lib/mcp-client';

export async function GET(req: NextRequest) {
  return NextResponse.redirect(buildOAuthAuthorizeUrl(req.nextUrl.origin || 'http://localhost:3000'));
}
