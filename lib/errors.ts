export class AppError extends Error {
  public readonly statusCode: number
  public readonly code: string

  constructor(message: string, code = 'APP_ERROR', statusCode = 500) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.statusCode = statusCode
  }

  toJSON() {
    return {
      error: true,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
    }
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR', 400)
  }
}

export class EmbeddingError extends AppError {
  constructor(message: string) {
    super(message, 'EMBEDDING_ERROR', 502)
  }
}

export class RetrievalError extends AppError {
  constructor(message: string) {
    super(message, 'RETRIEVAL_ERROR', 502)
  }
}

export class PitchError extends AppError {
  constructor(message: string) {
    super(message, 'PITCH_ERROR', 502)
  }
}
