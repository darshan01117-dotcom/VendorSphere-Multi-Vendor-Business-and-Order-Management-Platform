# Day 8 Learning Lab – MongoDB & Mongoose (Topics 33–37)

Run all Day 8 database examples cleanly on Windows PowerShell (requires local MongoDB service running on `127.0.0.1:27017`):
```powershell
npm run lab:day8
```

> **Isolation Note:** This lab connects exclusively to `mongodb://127.0.0.1:27017/vendorsphere_lab_day08` and collection `lab_students` — completely separate from VendorSphere's marketplace collections (`vendorsphere`).

---

## Topic 33: SQL vs NoSQL
- **Simple English:** SQL stores structured rows inside rigid tables and links relationships using foreign keys and JOINs. NoSQL document databases like MongoDB store JSON-like BSON documents in collections, matching JavaScript objects directly.
- **Thanglish:** SQL la data strict-ah rows/columns table format la irukkum. NoSQL (MongoDB) la flexible JSON-style documents ah collections kullae save panrom — Node.js JS objects ku natural ah match aagum.
- **Why & How:** Marketplace data mixes fixed references (`Order -> VendorOrder`) with nested snapshots (`productSnapshots[]`, `businessAddress`, `verificationDocuments[]`). Read full comparison in `sql-vs-nosql.md`.
- **Real-world example:** `server/src/models/Order.model.js` embeds checkout address and item snapshots while referencing `customerId` via `ObjectId`.
- **Practical Task:** Compare embedding vs referencing for VendorSphere `Cart` vs `Review`.
- **Viva Q&A:** *Q: Why is MongoDB faster to iterate on during full-stack JS projects?* **A:** JavaScript objects serialize cleanly to BSON documents without rigid table schema migrations or multi-table SQL joins for nested fields.

---

## Topic 34: MongoDB – Collections and Documents
- **Simple English:** A **database** holds **collections** (analogous to SQL tables), and each collection stores **documents** (JSON/BSON records with unique `_id` fields).
- **Thanglish:** MongoDB database kullae multiple **collections** irukkum; ovvoru collection kullae actual records BSON/JSON **documents** ah `_id` oda store aagum.
- **Why & How:** Documents keep related attributes together cleanly while automatic `_id` ObjectIds uniquely identify every row globally across distributed nodes.
- **Real-world example:** VendorSphere stores `users`, `vendorprofiles`, `categories`, `products`, `carts`, `orders`, `vendororders`, `payments`, `addresses`, `reviews`, `wishlists`, `notifications`, `coupons`, and `activitylogs`.
- **Working code:** `student-mongo-lab.js` (`LabStudent.collection.name`, `LabStudent.create(...)`).
- **Important lines explained:** `LabStudent.create({...})` inserts a JSON document into `lab_students` and returns auto-generated `_id` + `createdAt`/`updatedAt` timestamps.
- **Practical Task:** Add an optional `email` field to a student document and inspect how MongoDB stores `_id` and timestamps.
- **Viva Q&A:** *Q: What is BSON and why does MongoDB use it instead of plain text JSON?* **A:** Binary JSON (BSON) encodes JSON faster with extra rich types like `ObjectId`, `Date`, and exact integers (`Int32`/`Int64`).

---

## Topic 35: Mongoose – Introduction and Purpose
- **Simple English:** Mongoose is an ODM (Object Data Modeling) library for Node.js and MongoDB that adds schemas, validation, middleware hooks, custom methods, indexes, and `.populate()` joins.
- **Thanglish:** Mongoose na Node.js kum MongoDB kum naduvula irukura bridge (ODM). Idhu strict schema rules, field validation, references, and indexes add pannum.
- **Why & How:** Plain MongoDB drivers allow saving typos or invalid numbers cleanly; Mongoose blocks missing fields, invalid enums, or non-integer prices before writing to disk.
- **Real-world example:** `server/src/config/db.js` (`mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })`, `mongoose.set("strictQuery", true)`).
- **Working code:** `connect-db.js`.
- **Important lines explained:** `mongoose.connection.readyState === 1` checks if a live DB connection is active before creating duplicate connections.
- **Practical Task:** Pass a broken URI into `connectLabDatabase("mongodb://127.0.0.1:27099/bad")` and observe the connection error cleanly.
- **Viva Q&A:** *Q: What does ODM stand for?* **A:** Object Data Modeling — mapping MongoDB documents into application-level JavaScript model objects with validation and methods.

---

## Topic 36: Schema and Model
- **Simple English:** A **Schema** is the blueprint describing fields, types, defaults, and validators; a **Model** is the compiled constructor compiled from that schema used to create and query documents.
- **Thanglish:** **Schema** na document eppadi irukkanum nu sollura blueprint; **Model** na andha blueprint use panni database la save/find/update panra working tool.
- **Why & How:** Calling `mongoose.model("LabStudent", studentSchema)` binds the validation rules to the MongoDB `lab_students` collection.
- **Real-world example:** All 14 schemas + compiled models under `server/src/models/`.
- **Working code:** `student.model.js`.
- **Important lines explained:** `enum: ["CSE", "IT", "AI&DS", "ECE"]` restricts values; `unique: true` builds a unique MongoDB index on `rollNumber`.
- **Practical Task:** Try saving a `LabStudent` with `year: 7` or `department: "INVALID"` and observe Mongoose rejecting it with `ValidationError`.
- **Viva Q&A:** *Q: What is the difference between a Schema and a Model in Mongoose?* **A:** A Schema only defines shape and rules; a Model provides the interactive class API (`Model.create`, `Model.find`, `Model.findByIdAndUpdate`).

---

## Topic 37: CRUD Operations
- **Simple English:** CRUD covers creating (`create`), reading (`find`, `findOne`, `findById`), updating (`findByIdAndUpdate` / `findOneAndUpdate`), and deleting (`findOneAndDelete` / `deleteOne`) documents.
- **Thanglish:** Database kulla data-va create, read/filter, update, delete panra 4 basic operations dhaan CRUD.
- **Why & How:** `{ returnDocument: "after", runValidators: true }` ensures updates return the updated document AND re-run Mongoose schema validators rather than bypassing enum/min/max rules.
- **Real-world example:** `server/src/services/category.service.js` (`createCategory`, `listCategories`, `updateCategory`, `deleteCategory`) and `product.service.js`.
- **Working code:** `student-crud.js`.
- **Important lines explained:** `.lean()` returns fast plain JavaScript objects instead of heavy hydrated Mongoose Documents for read-only queries.
- **Practical Task:** Add a `.skip(skip).limit(limit)` pagination step inside `student-crud.js`.
- **Viva Q&A:** *Q: Why should `runValidators: true` be passed to `findByIdAndUpdate`?* **A:** Unlike `.save()` / `.create()`, Mongoose does not run schema validators automatically on `findOneAndUpdate` unless `runValidators: true` is specified.
