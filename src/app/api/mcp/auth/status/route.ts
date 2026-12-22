import { NextResponse } from 'next/server';
import {
  getLlmModel,
  getOAuthSession,
  getSwiggyFoodMcpUrl,
  isLlmConfigured,
  isMockEnvEnabled,
} from '@/lib/mcp-client';

export async function GET() {
  const session = getOAuthSession();
  return NextResponse.json({
    connected: Boolean(session?.accessToken),
    endpoint: getSwiggyFoodMcpUrl(),
    mockEnvFlag: isMockEnvEnabled(),
    llmConfigured: isLlmConfigured(),
    llmModel: getLlmModel(),
    safeDemoMode: true,
  });
}
