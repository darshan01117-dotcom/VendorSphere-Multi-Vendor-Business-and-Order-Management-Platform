import { runObjectsJsonDemo } from "./objects-json-spread-rest.js";
import { runSyncVsAsyncDemo } from "./sync-vs-async.js";
import { runPromisesDemo } from "./promises.js";
import { runAsyncAwaitDemo } from "./async-await.js";
import { runTryCatchCallbacksDemo } from "./try-catch-callbacks.js";

runObjectsJsonDemo();
await runSyncVsAsyncDemo();
await runPromisesDemo();
await runAsyncAwaitDemo();
await runTryCatchCallbacksDemo();
