# VendorSphere – Simulated Payment Workflow (Academic Only)

## 1. Purpose & Simulation Boundaries
VendorSphere implements an **explicitly simulated** academic payment layer inside [payment.service.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/services/payment.service.js) and [order.service.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/services/order.service.js).

- **Zero Real Money Transferred:** Every `Payment` record marks `isSimulated: true` (`immutable: true`) and generates synthetic `SIM-...` or `COD-...` references.
- **No Sensitive Credentials Collected:** Strict `.strict()` Zod schemas prevent submitting real card numbers, CVVs, banking passwords, or UPI PINs.

## 2. Supported Channels & Failure Handling
| Channel (`paymentMethod`) | Initial Payment Status | Stock Deducted? | Cart Cleared? |
|---|---|---|---|
| `simulated` / `simulated_upi` / `simulated_card` (`outcome: "success"`) | `Paid` | Yes | Yes |
| `cash_on_delivery` | `Pending` (settles to `Paid` upon `Delivered`) | Yes | Yes |
| `simulated_*` (`outcome: "failure"`) | `Failed` (HTTP `402` w/ `failureReason`) | **No** | **No** |

- Customers can retry `Failed` or settle `Pending` payments cleanly via `POST /api/v1/payments/simulate`. Only on successful settlement does the backend deduct stock atomically and clear the cart.
- Cancelled paid orders transition `Payment.paymentStatus` to simulated `"Refunded"`.
