import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { storedSourcePlans, emptyLocalDocument } from "../src/domain/localDocument.ts";

test("retired personal presets and parallel plan modules are absent from application source", () => {
  for (const path of ["src/data/initial.ts","src/data/timedRoutines.ts","src/data/ttReset.ts","src/domain/sharedPlan.ts","src/engine/timedReadiness.ts","src/features/training/planAlternatives.ts","src/engine/weekly.ts","src/engine/variants.ts","src/domain/setup.ts"]) {
    assert.equal(existsSync(new URL("../" + path, import.meta.url)), false, path);
  }
  assert.deepEqual(storedSourcePlans(emptyLocalDocument), []);
  assert.deepEqual(storedSourcePlans({ ...emptyLocalDocument, sessions: [{ id: "old" }] }), []);
});
