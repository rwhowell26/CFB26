import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeTitleOverrides } from "./ncaa-championships";

test("sanitize keeps known sport/year champion overrides", () => {
  const next = sanitizeTitleOverrides({
    Football: { "2026-27": "Indiana", "nope": "Alabama", extra: 3 },
    UnknownSport: { "2026-27": "Iowa" },
    Equestrian: { "2026-27": "Auburn" },
  });
  assert.deepEqual(next, {
    Football: { "2026-27": "Indiana" },
    Equestrian: { "2026-27": "Auburn" },
  });
});

test("sanitize rejects junk and returns a stable empty object", () => {
  assert.equal(sanitizeTitleOverrides(null), sanitizeTitleOverrides("x"));
  assert.deepEqual(sanitizeTitleOverrides({ Football: { "2026": "Indiana" } }), {});
});
