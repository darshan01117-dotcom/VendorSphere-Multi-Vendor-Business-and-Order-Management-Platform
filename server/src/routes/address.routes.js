import { Router } from "express";
import * as addressController from "../controllers/address.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/request-validation.middleware.js";
import {
  addressIdParamSchema,
  createAddressBodySchema,
  updateAddressBodySchema,
} from "../validators/address.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles("customer"));

router.get("/", addressController.getAddresses);
router.post(
  "/",
  validateRequest({ body: createAddressBodySchema }),
  addressController.createAddress
);
router.put(
  "/:id",
  validateRequest({ params: addressIdParamSchema, body: updateAddressBodySchema }),
  addressController.updateAddress
);
router.delete(
  "/:id",
  validateRequest({ params: addressIdParamSchema }),
  addressController.deleteAddress
);

export default router;
