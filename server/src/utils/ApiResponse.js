export class ApiResponse {
  constructor(statusCode, message = "Request completed successfully", data = {}) {
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
  }
}

export function sendSuccess(res, statusCode = 200, message = "Request completed successfully", data = {}) {
  return res.status(statusCode).json(new ApiResponse(statusCode, message, data));
}
