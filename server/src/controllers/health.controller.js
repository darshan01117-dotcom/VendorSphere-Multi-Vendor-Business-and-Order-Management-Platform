import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as healthService from "../services/health.service.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export function checkHealth(req, res) {
  const health = healthService.getHealthStatus();
  return sendSuccess(res, HTTP_STATUS.OK, "VendorSphere API is healthy", health);
}
