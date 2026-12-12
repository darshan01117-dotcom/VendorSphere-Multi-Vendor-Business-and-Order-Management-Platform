# Topic 33 – SQL vs NoSQL (Document Modeling vs Relational Tables)

## Simple English
SQL databases (like MySQL and PostgreSQL) store structured data in fixed tables with rows, columns, and foreign-key JOINs. NoSQL document databases (like MongoDB) store flexible JSON-like BSON documents inside collections, letting related details either embed cleanly or link via `ObjectId` references.

## Thanglish
SQL databases-la table, row, column format strict-ah irukkum. Ana NoSQL (MongoDB) la collections kullae JSON maari documents store aagum — field structure flexible-ah irukkum, adhe neram JavaScript objects kooda straight-ah match aagum.

## Why & How
- **Why MongoDB fits VendorSphere:** A product can hold an array of images (`images[]`), a `VendorProfile` stores embedded `verificationDocuments[]` and `businessAddress`, and an `Order` freezes `productSnapshots[]` and `shippingAddress` at checkout time without needing extra join tables when a seller later updates their price.
- **How VendorSphere models relationships:** It combines **embedded subdocuments** (checkout snapshots, verification metadata, address blocks) with **normalized `ObjectId` references** (`User -> VendorProfile`, `VendorProfile -> Product`, `Category -> Product`, `Order -> VendorOrder -> Payment`).

## SQL vs NoSQL Comparison
| Feature | SQL (Relational) | NoSQL (MongoDB Document DB) |
|---|---|---|
| Storage Unit | Tables, Rows, Columns | Collections, BSON Documents |
| Schema | Fixed upfront schema + ALTER migrations | Flexible schema (structured cleanly in Mongoose) |
| Relationships | Normalized tables + SQL `JOIN`s | Embedding + `ObjectId` `.populate()` / `$lookup` |
| Scaling | Typically vertical scaling | Native horizontal sharding + replica sets |
| Best Use Case | Strict multi-table tabular accounting | Fast JS/JSON apps, nested snapshots, catalogs |

## Real-World VendorSphere Example
Look at `server/src/models/Order.model.js` and `VendorOrder.model.js`:
- Rather than reading mutable live product prices via SQL `JOIN`s when showing old invoices, MongoDB embeds an immutable `productSnapshots[]` array right inside the order document, while keeping `customerId` and `subOrders` referenced cleanly via `ObjectId`.

## Practical Task
Inspect `docs/database-design.md` and explain why `Cart` embeds `items[]` inside one user document while `VendorOrder` lives in its own collection referencing `Order` and `VendorProfile`.

## Viva Questions & Answers
1. **Q:** *If MongoDB is schema-less at the database engine level, why use Mongoose?*  
   **A:** Mongoose enforces application-level structure, required fields, types, enums, custom validators (like whole integer paise), and indexes directly in Node.js before saving documents to MongoDB.
2. **Q:** *When should you embed vs reference data in MongoDB?*  
   **A:** Embed small, bounded child data needed alongside the parent or requiring a historical point-in-time snapshot (`shippingAddress`, `productSnapshots`, `statusHistory`); reference large or independently queried collections (`Product`, `VendorProfile`, `Order`, `VendorOrder`).
