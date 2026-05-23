import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { AppError, ValidationError } from '@/lib/errors'
import { FeedbackSchema } from '@/lib/validators'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const feedback = FeedbackSchema.parse(body)

    return NextResponse.json({
      status: 'ok',
      success: true,
      feedback,
    })
  } catch (unknownError) {
    if (unknownError instanceof ZodError) {
      const error = new ValidationError('Invalid feedback payload')
      return NextResponse.json({ error: error.message, details: unknownError.flatten() }, { status: 400 })
    }
    if (unknownError instanceof AppError) {
      return NextResponse.json({ error: unknownError.message }, { status: unknownError.statusCode })
    }
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }
}
