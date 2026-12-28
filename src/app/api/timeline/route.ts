import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getTimelineIssues } from '@/lib/github';
import { getAccessToken, getAnonymousReadToken } from '@/lib/server-auth';

export const dynamic = 'force-dynamic';

/** Stellar 动态时间线等跨站组件直接读取，需开放 CORS */
const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
};

/** GET /api/timeline?labels=shuoshuo&per_page=30&page=1 — GitHub Issues 兼容格式 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Number.parseInt(searchParams.get('page') ?? '1', 10) || 1;
    const perPageParam =
      searchParams.get('per_page') ??
      searchParams.get('limit') ??
      searchParams.get('perPage') ??
      '30';
    const perPage = Number.parseInt(perPageParam, 10) || 30;
    const labelsParam = searchParams.get('labels') ?? searchParams.get('label');
    const extraLabels = (labelsParam ?? '')
      .split(',')
      .map(label => label.trim())
      .filter(label => label.length > 0 && label.toLowerCase() !== 'shuoshuo');

    const session = await getServerSession(authOptions);
    const token =
      (await getAccessToken(request)) ??
      (session?.user ? undefined : getAnonymousReadToken());

    const issues = await getTimelineIssues({
      page,
      perPage,
      labels: extraLabels,
      token,
    });

    return NextResponse.json(issues, { headers: CORS_HEADERS });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: message },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
