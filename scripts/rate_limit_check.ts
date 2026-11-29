// Jalankan: node scripts/rate_limit_check.ts
import assert from "node:assert/strict";
import { createRateLimit } from "../src/lib/rate-limit.ts";

const allow = createRateLimit({ perClientMs: 2000, globalPerSecond: 5 });
assert.equal(allow("a", 0), true);
assert.equal(allow("a", 500), false, "klien sama dalam 2 detik ditolak");
assert.deepEqual(["b", "c", "d", "e"].map(c => allow(c, 600)), [true, true, true, true]);
assert.equal(allow("f", 700), false, "total lebih dari 5 per detik ditolak");
assert.equal(allow("f", 1100), true, "jendela baru dibuka lagi");
assert.equal(allow("a", 2100), true, "klien sama boleh lagi setelah 2 detik");
console.log("rate limit: lulus");
