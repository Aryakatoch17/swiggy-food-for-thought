import { NextResponse } from 'next/server';
import { getOAuthSession, getSwiggyMcpUrl } from '@/lib/mcp-client';

export async function GET() {
  return NextResponse.json({
    connected: Boolean(getOAuthSession()?.accessToken),
    endpoint: getSwiggyMcpUrl(),
    safeDemoLock: true,
  });
}
