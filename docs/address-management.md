# VendorSphere – Customer Address Book Management

## 1. Schema & Validation
`Address` ([Address.model.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor Business and Order Management Platform/server/src/models/Address.model.js)) stores per-customer delivery addresses (`label`, `fullName`, `phone`, `addressLine` [Line 1], `addressLine2`, `city`, `state`, `postalCode` [6 digits], `country`, `isDefault`), indexed by `{ customerId: 1, isDefault: -1, createdAt: -1 }`.

## 2. Default Address & Ownership Integrity
- Up to `10` saved addresses per customer are allowed.
- The customer's first saved address is marked `isDefault: true` automatically.
- Creating or updating an address with `isDefault: true` resets `isDefault: false` on that customer's other addresses cleanly inside [address.service.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/services/address.service.js).
- Deleting the active `isDefault` address automatically promotes the customer's most recent remaining address.
- Cross-customer `PUT /api/v1/addresses/:id` and `DELETE /api/v1/addresses/:id` requests fail immediately with `403 Forbidden`.
