/**
 * Recursively strips keys beginning with "$" or containing "." to guard against
 * MongoDB operator injection in untrusted payloads before Phase 5 ODM integration.
 */
export function stripMongoOperators(value) {
  if (Array.isArray(value)) {
    return value.map(stripMongoOperators);
  }

  if (value && typeof value === "object" && value.constructor === Object) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }
      clean[key] = stripMongoOperators(val);
    }
    return clean;
  }

  return value;
}
