import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { Address } from "../models/Address.model.js";
import { ApiError } from "../utils/ApiError.js";

const MAX_CUSTOMER_ADDRESSES = 10;

function assertValidObjectId(id, label = "address") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

export async function listAddresses(customerId) {
  const addresses = await Address.find({ customerId })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();

  return {
    addresses,
    count: addresses.length,
  };
}

export async function createAddress(customerId, payload) {
  const existingCount = await Address.countDocuments({ customerId });
  if (existingCount >= MAX_CUSTOMER_ADDRESSES) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Maximum ${MAX_CUSTOMER_ADDRESSES} saved delivery addresses allowed per customer.`
    );
  }

  // First saved address automatically becomes default unless user has existing addresses
  const shouldBeDefault = Boolean(payload.isDefault) || existingCount === 0;

  if (shouldBeDefault) {
    await Address.updateMany(
      { customerId, isDefault: true },
      { $set: { isDefault: false } }
    );
  }

  const created = await Address.create({
    ...payload,
    customerId,
    addressLine2: payload.addressLine2 || "",
    isDefault: shouldBeDefault,
  });

  return { address: created.toObject() };
}

export async function updateAddress(customerId, addressId, payload) {
  assertValidObjectId(addressId, "address");

  const existing = await Address.findById(addressId);
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Delivery address not found.");
  }
  if (String(existing.customerId) !== String(customerId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only modify your own delivery addresses."
    );
  }

  if (payload.isDefault === true) {
    await Address.updateMany(
      { customerId, _id: { $ne: existing._id }, isDefault: true },
      { $set: { isDefault: false } }
    );
  }

  const updatable = [
    "label",
    "fullName",
    "phone",
    "addressLine",
    "addressLine2",
    "city",
    "state",
    "postalCode",
    "country",
    "isDefault",
  ];
  for (const field of updatable) {
    if (payload[field] !== undefined) {
      existing[field] = payload[field];
    }
  }

  await existing.save();
  return { address: existing.toObject() };
}

export async function deleteAddress(customerId, addressId) {
  assertValidObjectId(addressId, "address");

  const existing = await Address.findById(addressId);
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Delivery address not found.");
  }
  if (String(existing.customerId) !== String(customerId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only delete your own delivery addresses."
    );
  }

  const wasDefault = Boolean(existing.isDefault);
  await Address.deleteOne({ _id: existing._id });

  if (wasDefault) {
    const replacement = await Address.findOne({ customerId }).sort({ createdAt: -1 });
    if (replacement) {
      replacement.isDefault = true;
      await replacement.save();
    }
  }

  return { deletedAddressId: existing._id };
}
