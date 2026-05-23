import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const body = await request.json()
  return NextResponse.json({
    status: 'ok',
    message: 'Profile embedding endpoint is not implemented yet',
    input: body,
  })
}
