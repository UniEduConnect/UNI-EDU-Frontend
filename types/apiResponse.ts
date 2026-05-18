interface ApiResponse<T> {
    statusCode: number
    message: string
    data: T
}

interface ErrorResponse {
    statusCode: number
    message: string
    title: string
    errors: ErrorDetail[]
}

interface ErrorDetail {
    field: string
    messages: string[]
}
