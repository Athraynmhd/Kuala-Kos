// Jalankan: node scripts/safe_next_check.ts
import assert from "node:assert/strict";
import { loginHref, safeNext } from "../src/lib/safe-next.ts";

for (const ok of ["/akun", "/kos/kos-putri-darussalam-1", "/listing-topmap-grid?kosType=Kos+Putri"]) assert.equal(safeNext(ok), ok);
for (const bad of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "/akun\nSet-Cookie:x", "akun"]) {
    assert.equal(safeNext(bad), "/akun", String(bad));
}
assert.equal(loginHref("/kos/a-1?x=1&y=2"), "/login?next=%2Fkos%2Fa-1%3Fx%3D1%26y%3D2");
console.log("safe next: lulus");
