# VendorSphere – Vendor Verification & Onboarding Workflow (Phase 7)

## 1. Six Verification States
VendorSphere implements an explicit 6-state backend state machine (`server/src/constants/vendorWorkflow.js`):
1. **`Pending`**: Initial status upon vendor registration or `POST /api/v1/vendors/apply`.
2. **`Under Review`**: Administrator has claimed/opened the application for inspection.
3. **`Correction Required`**: Administrator identified missing/unclear business information or documents and provided mandatory remarks (`>= 5` chars).
4. **`Approved`**: Administrator approved the storefront. Unlocks approved-vendor operations (`requireApprovedVendor`) and public storefront visibility.
5. **`Rejected`**: Administrator declined the application with a mandatory reason. Vendor can still view remarks and resubmit corrections.
6. **`Suspended`**: Administrator suspended the business with a mandatory reason; blocks approved-vendor actions, selling visibility, and active sign-in (`403`).

---

## 2. Verification State Machine Flowchart

```mermaid
flowchart TD
    Start["Vendor Registers or Submits Application"] --> Pending["Pending (Default Initial Status)"]
    Pending -->|"Admin opens review"| UnderReview["Under Review"]
    Pending -->|"Admin approves directly"| Approved["Approved (Storefront & Selling Unlocked)"]
    Pending -->|"Admin requests changes + remark"| Correction["Correction Required"]
    Pending -->|"Admin declines + reason"| Rejected["Rejected"]

    UnderReview -->|"All documents verified"| Approved
    UnderReview -->|"Fix needed + remark"| Correction
    UnderReview -->|"Ineligible + reason"| Rejected
    UnderReview -->|"Policy hold + reason"| Suspended["Suspended (Access Blocked)"]

    Correction -->|"Vendor updates & calls /vendors/me/resubmit"| Pending
    Rejected -->|"Vendor updates & calls /vendors/me/resubmit"| Pending

    Approved -->|"Violation / audit + reason"| Suspended
    Approved -->|"Re-verification needed + remark"| Correction
    Suspended -->|"Admin reinstates after review"| Approved
    Suspended -->|"Admin re-opens check"| UnderReview
```

---

## 3. Security, Ownership & Notification Hooks
- **Backend Transition Validation:** `canAdminTransitionVendor()` & `canVendorResubmit()` block invalid transitions (e.g., `Approved -> Pending` directly or resubmitting while `Pending`/`Approved`) with `400 Bad Request`.
- **Audit Trail:** Every submission, upload, review, correction request, resubmission, approval, rejection, and suspension appends both:
  1. `VendorProfile.applicationHistory[]` (`fromStatus`, `toStatus`, `changedBy`, `actorRole`, `remark`, `changedAt`).
  2. Immutable `ActivityLog` entry via `server/src/services/audit.service.js`.
- **Persistent Notifications:** Every workflow transition saves a `Notification` document in MongoDB **before** calling any future Phase 11 Socket.IO real-time emitter hook (`server/src/services/notification.service.js`).

---

## 4. Private Document Handling (`server/src/utils/storageAdapter.js`)
- Uploaded demonstration files (`.pdf`, `.png`, `.jpg`/`.jpeg`, max `2 MB`, max `5` per vendor) pass **magic-byte signature inspection** (`%PDF-`, PNG `89 50 4E 47`, JPEG `FF D8 FF`) via `multer.memoryStorage()` before writing to disk.
- Executable extensions (`.exe`, `.bat`, `.js`, `.sh`, `.html`, `.svg`) and binary signatures (`MZ`, `ELF`) are rejected immediately even when renamed as `.pdf`.
- Files are stored outside static serving directories (`server/uploads/verification/`) under randomized safe filenames and served strictly behind authenticated endpoints (`GET /api/v1/vendors/me/documents/:docId` for owning vendor and `GET /api/v1/admin/vendors/:id/documents/:docId` for Admin) with `X-Content-Type-Options: nosniff` and `Cache-Control: no-store`.
