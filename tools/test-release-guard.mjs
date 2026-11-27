import assert from 'node:assert';
import { normalizeApiOrigin, validateReleaseOrigin } from '../next.config.ts';

// Use checkReleaseGuard alias to match test names
const checkReleaseGuard = validateReleaseOrigin;

console.log("=== Testing normalizeApiOrigin & Release Guard ===");

// 1. Valid URLs with and without /api/v1
assert.strictEqual(normalizeApiOrigin("http://api.internal:8080"), "http://api.internal:8080");
assert.strictEqual(normalizeApiOrigin("http://api.internal:8080/"), "http://api.internal:8080");
assert.strictEqual(normalizeApiOrigin("http://api.internal:8080/api/v1"), "http://api.internal:8080");
assert.strictEqual(normalizeApiOrigin("http://api.internal:8080/api/v1/"), "http://api.internal:8080");
assert.strictEqual(normalizeApiOrigin("https://api.internal"), "https://api.internal");
console.log("✓ Normalization strips optional /api/v1 and trailing slashes correctly");

// 2. Reject non-HTTP(S)
assert.throws(() => normalizeApiOrigin("ftp://api.internal:8080"), /must use http:\/\/ or https:\/\//);
console.log("✓ Rejects ftp:// and other non-http protocols");

// 3. Reject credentials
assert.throws(() => normalizeApiOrigin("http://user:pass@api.internal:8080"), /must not contain credentials/);
console.log("✓ Rejects embedded credentials");

// 4. Reject query parameters
assert.throws(() => normalizeApiOrigin("http://api.internal:8080?key=val"), /must not contain query parameters/);
console.log("✓ Rejects query parameters");

// 5. Reject unexpected paths
assert.throws(() => normalizeApiOrigin("http://api.internal:8080/v2/foo"), /unexpected paths/);
console.log("✓ Rejects unexpected path suffixes");

// 6. Release guard blocks localhost, 127.0.0.1, [::1], 0.0.0.0
assert.throws(() => checkReleaseGuard("http://localhost:8080", true), /cannot bake localhost/);
assert.throws(() => checkReleaseGuard("http://127.0.0.1:8080", true), /cannot bake 127.0.0.1/);
assert.throws(() => checkReleaseGuard("http://[::1]:8080", true), /cannot bake \[::1\]/);
assert.throws(() => checkReleaseGuard("http://0.0.0.0:8080", true), /cannot bake 0.0.0.0/);
console.log("✓ Release guard blocks localhost, 127.0.0.1, [::1], and 0.0.0.0");

// 7. Non-release allows localhost (for local smoke builds)
assert.doesNotThrow(() => checkReleaseGuard("http://localhost:8080", false));
console.log("✓ Non-release mode allows local smoke defaults");

// 8. Expected origin check
assert.throws(
  () => checkReleaseGuard("http://wrong-api:8080", true, "http://api.internal:8080"),
  /does not match expected origin/
);
assert.doesNotThrow(
  () => checkReleaseGuard("http://api.internal:8080", true, "http://api.internal:8080")
);
console.log("✓ Expected origin verification blocks mismatched destinations");

console.log("\nALL 8 RELEASE GUARD TEST SUITES PASSED CLEANLY!");
