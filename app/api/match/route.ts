import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { AppError, ValidationError } from '@/lib/errors'
import { QuestionnaireSchema, MatchResponseSchema } from '@/lib/validators'
import { buildProfileText } from '@/lib/profile-builder'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const answers = QuestionnaireSchema.parse(body)
    const profileText = buildProfileText(answers)

    const responseBody = MatchResponseSchema.parse({ results: [] })

    return NextResponse.json({
      status: 'ok',
      profile_text: profileText,
      ...responseBody,
    })
  } catch (unknownError) {
    if (unknownError instanceof ZodError) {
      const error = new ValidationError('Invalid questionnaire payload')
      return NextResponse.json({ error: error.message, details: unknownError.flatten() }, { status: 400 })
    }
    if (unknownError instanceof AppError) {
      return NextResponse.json({ error: unknownError.message }, { status: unknownError.statusCode })
    }
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }
}
