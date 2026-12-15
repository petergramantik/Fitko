import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {emptyNativeInstallation,personalDataOnly} from "../src/storage/nativeLocalBootstrap.ts";

test("retired personal presets and parallel plan modules are absent from application source", () => {
  for (const path of ["src/data/initial.ts","src/data/timedRoutines.ts","src/data/ttReset.ts","src/domain/sharedPlan.ts","src/engine/timedReadiness.ts","src/features/training/planAlternatives.ts","src/engine/weekly.ts","src/engine/variants.ts","src/domain/setup.ts"]) {
    assert.equal(existsSync(new URL("../" + path, import.meta.url)), false, path);
  }
  assert.deepEqual(emptyNativeInstallation.workouts,[]);
  assert.deepEqual(personalDataOnly({ ...emptyNativeInstallation,planFormat:2 }).workouts,[]);
});

import { readFileSync } from "node:fs";
test("retired screen styles stay removed while current library and timer styles remain", () => {
  const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  for (const name of ["exercise-log","set-inputs","plan-ex","plan-item","training-set","training-active","rest-display","session-note","plan-exercise","plan-exercise-name","plan-exercise-head","plan-exercise-content","plan-exercise-swap","plan-alternatives","plan-alternative-options","weekly-exercises","timed-plans","timed-player","timed-new","timed-technique","timed-edit-step"]) assert.doesNotMatch(css,new RegExp("\\."+name+"(?![\\w-])"),name);
  assert.match(css,/\.timed-clock\s*\{/);
  assert.match(css,/\.library-exercise\[open\] > summary\s*\{/);
  assert.match(css,/\.timed-moves\s*\{/);
});

test("retired format implementation does not remain in source",()=>{for(const path of ["src/data/exerciseProfiles.ts","src/domain/fitkoActivity.ts","src/domain/fitkoBackup.ts","src/domain/fitkoLegacy.ts","src/domain/fitkoMedia.ts","src/domain/fitkoV2.ts","src/domain/fitkoV2Program.ts","src/domain/fitkoV2Schema.ts","src/domain/fitkoV2Store.ts","src/domain/fitkoVisual.ts","src/domain/localBackupUpgrade.ts","src/domain/localCoachActions.ts","src/domain/localDocument.ts","src/domain/localDraftInputs.ts","src/domain/localDraftMigration.ts","src/domain/localPlanBootstrap.ts","src/domain/localPlanMigration.ts","src/domain/localPlanProgression.ts","src/domain/localPlanRecommendations.ts","src/domain/planSchedule.ts","src/domain/storedTimedExercise.ts","src/domain/timed.ts","src/domain/training.ts","src/engine/progression.ts","src/features/training/legacyMigration.ts","src/storage/localPlanBootstrap.ts"])assert.equal(existsSync(new URL("../"+path,import.meta.url)),false,path);});
