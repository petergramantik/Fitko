# OpenSet core + Fitko Plus (architecture proposal)

> The approved [V3.5 Plus design](plus-v35.md) supersedes the module grouping and selection rules in this historical proposal. One optional Plus extension combines Language, Technique and Media for each exercise.

## Invariants
- OpenSet is the sole active semantic model for exercise libraries, workouts, programs and execution, subject to a pinned upstream schema audit. No competing proprietary workout format.
- Free Exercise DB is an upstream data source only; convert it into valid OpenSet exercise definitions. Keep provenance and exact upstream IDs in a catalog mapping. Do not redistribute its images without independent license verification.
- Every exercise and workout works without Plus. Plus is an optional independently versioned sidecar, not an exercise replacement or prescription. No personal plans, history or personal data in public distribution.
- Preserve other local data (measurements, equipment, calendar) in redesign; current workouts will be recreated from user exports, no historical execution migration needed per owner. Keep production intact until QA and IMP.

## Identity
Publish a versioned unified OpenSet library, with persistent exercise IDs (snake_case). Registry maps upstream library ID + upstream exercise ID to canonical ID. Never reuse IDs. Deduplicate only when movement, equipment, laterality and technique actually match; ambiguous variants remain distinct. Plus targets the canonical library ID + exercise ID and a fingerprint of movement-relevant base fields (not translated display names); store tested library revision. If incompatible, show base exercise, mark Plus stale and require review. Keep old package revisions until replacement explicitly accepted.

## Plus sidecar (proposed v1, not final schema)
One exercise per package, with multiple locales and optional modules. JSON manifest and optional local media in ZIP (.fitplus, approved extension). Plain JSON supported for text-only AI authoring. Target, revision, authorship, provenance, source references, license, review status, content and media metadata. No series, weights or workout IDs in Plus. Standard OpenSet fields stay authoritative; Plus only supplements them.
Content modules: setup, ordered movement phases, breathing, checkpoints, common mistakes and corrections, safety/limitations, detailed muscle roles, instructional images/videos. Comparison pairs contain explicitly labeled correct/incorrect images with matching viewpoint and a correction. Unreviewed AI content is visibly marked; no fabricated review or source. Media each has relative path, MIME, byte size, SHA-256, alt text, attribution and rights. Validate referential integrity and bounded safe archive extraction; reject remote executable content, path traversal and undeclared files.
Multiple packages/revisions can exist; one explicitly selected compatible revision per exercise and locale, with deterministic locale fallback. Import preview, validate, install/update, export, remove, revert. Removing Plus never deletes exercise/workout. Base catalog and Plus cache work offline. Full local backup includes private Plus packages and catalog mappings. Public catalogs contain only general licensed content.

## Runtime
OpenSet parser/validator -> normalized library resolver -> workout engine. Separate Plus resolver -> view model that supplements exercise details only. IndexedDB stores pinned base catalog, installed Plus and media, and personal OpenSet documents separately. Workout player never depends on Plus; asset URLs created from locally validated files. Share standard OpenSet JSON alone, optionally a transport ZIP with library/media/Plus documents for offline delivery (not a competing semantic format).

## AI workflow
One public entry page links pinned OpenSet spec and schemas, canonical catalog (IDs, source, Plus coverage and review status), Plus schema, examples, validation instructions. Agent first looks up IDs, reuses exact exercise definitions, creates missing OpenSet definitions only when necessary, and generates Plus independently. Output valid OpenSet library/workout/program documents and optional Plus JSON/ZIP. Private exercise index may be explicitly exported by user; never publish private data automatically. Schema alone cannot guarantee technical correctness: review actual content and image anatomy before marking verified.

## Acceptance criteria
1. Standard OpenSet workout with no Plus starts and finishes offline.
2. Same workout with Plus installed displays detailed technique; prescribed metrics and execution unchanged.
3. Plus can be created by an external AI, imported independently, replaced, exported, removed and backed up.
4. Unknown target, ambiguous mapping, incompatible fingerprint, incorrect media hashes and unsafe archives are rejected or quarantined without altering base data.
5. Existing Fitko technique cards and reviewed media mapped to correct canonical variants; no error image shown as correct.
6. Source catalog updates never silently change target movement. No unlicensed source images distributed.
7. Public documentation and examples validated against pinned actual upstream schemas; tests cover both base-only and Plus use.
8. No production deployment until audit, implementation, automated and browser QA and owner approval.

This file describes proposed architecture, not implemented behavior. Verify current upstream release and schema details during audit (public exercise library docs currently show v1.0 examples).
