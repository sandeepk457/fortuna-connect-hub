export class ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: unknown;

  constructor(message: string, data: T, meta?: unknown) {
    this.success = true;
    this.message = message;
    this.data = data;
    this.meta = meta;
  }
}
