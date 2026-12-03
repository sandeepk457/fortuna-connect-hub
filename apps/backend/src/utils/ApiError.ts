export class ApiError extends Error {
  public statusCode: number;
  public code: string;
  public errors: unknown[];

  constructor(
    statusCode: number,
    message: string,
    code = "API_ERROR",
    errors: unknown[] = []
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
    this.name = "ApiError";
  }
}
