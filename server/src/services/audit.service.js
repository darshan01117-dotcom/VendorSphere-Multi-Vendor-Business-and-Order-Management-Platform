import { ActivityLog } from "../models/ActivityLog.model.js";

/**
 * Persists an immutable audit trail record without storing secrets or raw documents.
 */
export async function recordActivityLog({
  userId,
  action,
  entityType,
  entityId = null,
  description,
  metadata = {},
}) {
  if (!userId || !action || !entityType || !description) {
    return null;
  }

  return ActivityLog.create({
    userId,
    action,
    entityType,
    entityId,
    description,
    metadata,
  });
}

export async function listActivityLogs(query = {}) {
  const { entityType, action, userId, page = 1, limit = 20 } = query;
  const filter = {};

  if (entityType) filter.entityType = entityType;
  if (action) filter.action = action;
  if (userId) filter.userId = userId;

  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate("userId", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    ActivityLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}
