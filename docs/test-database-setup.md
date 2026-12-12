# Test Database Setup (Windows 11)

- All backend integration suites run with `NODE_ENV=test` (enforced in `server/scripts/run-tests.js`).
- `getActiveMongoUri()` resolves `MONGODB_TEST_URI` (`mongodb://127.0.0.1:27017/vendorsphere_test`), never touching `vendorsphere` development or production databases.
- Suites run sequentially (`--runInBand`) and drop/disconnect `vendorsphere_test` cleanly in `afterAll`.
