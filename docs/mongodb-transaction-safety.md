# VendorSphere – MongoDB Transaction & Standalone Safety Strategy

## 1. Actual Local Topology Inspection
Live verification on this Windows 11 environment confirmed:
- MongoDB `127.0.0.1:27017` runs as a **`standalone`** instance (`checkTransactionSupport() -> { supportsTransactions: false, mode: "standalone" }`).
- Multi-document ACID transactions (`session.withTransaction`) require a **replica set** or sharded cluster and fail on standalone servers.

## 2. Adaptive Strategy Implemented in [order.service.js](file:///c:/Users/Darshan/OneDrive/Desktop/VendorSphere%20%E2%80%93%20Multi-Vendor%20Business%20and%20Order%20Management%20Platform/server/src/services/order.service.js)
1. **Replica Set Path (`supportsTransactions === true`):** Wraps conditional stock decrements, `Order`, `VendorOrder[]`, `Payment`, coupon increment, and `Cart` clearance inside `session.withTransaction(...)`.
2. **Standalone Safe Path (`supportsTransactions === false`):**
   - **No Overselling:** Uses MongoDB atomic single-document conditional `Product.findOneAndUpdate({ _id, stock: { $gte: qty }, isActive: true, approvalStatus: "Approved", productStatus: { $nin: ["Draft", "Archived"] } }, { $inc: { stock: -qty, salesCount: qty } })`. Concurrent buyers racing on the last `1` unit cannot decrement below `0`.
   - **Compensating Rollback Ledger:** Tracks every `deductedStock[]` update, coupon increment, and partial document created; any failure restores previous stock counts (`restoreStockForItems`) and deletes partial records.
   - **Delayed Cart Clearance:** `Cart` is cleared **last** only after all creations succeed.
   - **Idempotency Shield:** Enforces a partial unique index `{ customerId: 1, idempotencyKey: 1 }` (`partialFilterExpression: { idempotencyKey: { $type: "string" } }`) plus an in-flight per-key lock so rapid retries replay cleanly without double orders or double stock deduction.

## 3. Standalone Limitations & Optional Windows Replica Set Setup
- **Limitation on Standalone:** Without multi-document snapshots, a hard OS power loss mid-checkout between compensating rollback steps requires idempotent replay/reconciliation rather than automated wired-tiger journal rollback.
- **Optional Production / Local Replica-Set Setup (Documented Only — Host Config Unchanged):** To enable native transactions on Atlas, use standard `mongodb+srv://` Atlas URI; locally on Windows 11, configure `replication: { replSetName: "rs0" }` in `mongod.cfg`, restart service, and run `mongosh --eval "rs.initiate()"`.
