# Security Specification — TTOOLS P3H Workbook

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: Every record across `workbookSettings`, `prospects`, `dailyLogs`, `weeklyPlans`, and `weeklyEvaluations` belongs exclusively to a single verified authenticated P3H user (`ownerId == request.auth.uid`). `prospects` contains PII (`nik`, `email`, `noWa`, `alamatKtp`, `alamatUsaha`), so both `get` and `list` are strictly restricted to `resource.data.ownerId == request.auth.uid`.
2. **Verified Identity Gate**: Every write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Audit Fields**: `ownerId` and `createdAt` can never be mutated after document creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **No Shadow Fields & Strict Boundaries**: Every create validates exact required and allowed key sets (`hasAll` + `hasOnly`). Every update enforces Action-Based `affectedKeys().hasOnly(...)` wrapped by `isValid[Entity](incoming())`. Every string enforces explicit `.size() <= MAX` limits matching `firebase-blueprint.json`.
5. **Path ID Hardening**: Document IDs on single-document operations (`get`, `create`, `update`, `delete`) must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$` and `size() <= 128`).
6. **Global Default Deny**: `match /{document=**} { allow read, write: if false; }` is declared first.

## 2. The "Dirty Dozen" Attack Payloads (All MUST return PERMISSION_DENIED)
1. **Unauthenticated Read** on `/prospects/p1` (`auth: null`) -> DENIED.
2. **Cross-Tenant PII Read** on `/prospects/p1` (`auth.uid: "attacker"`, doc `ownerId: "victim"`) -> DENIED.
3. **Unscoped List Scraping** on `/prospects` without matching `ownerId == request.auth.uid` -> DENIED.
4. **Identity Spoofing on Create** (`ownerId: "otherUser"` while `auth.uid: "attacker"`) -> DENIED.
5. **Unverified Email Write** (`auth.token.email_verified: false`) on `/dailyLogs/l1` -> DENIED.
6. **Shadow / Ghost Field Injection** on `/prospects/p1` create adding `"isAdmin": true` -> DENIED.
7. **Shadow Update Injection** on `/workbookSettings/u1` update adding `"planTier": "enterprise"` -> DENIED.
8. **Immutable Field Tampering** on `/weeklyPlans/w1` update changing `ownerId` or `createdAt` -> DENIED.
9. **Client Timestamp Forgery** on `/weeklyEvaluations/e1` create passing client date instead of `request.time` -> DENIED.
10. **Value Poisoning / Oversized String** on `/prospects/p1` setting `namaUsaha` to 500-char string (`> 180`) -> DENIED.
11. **Invalid Enum Injection** on `/dailyLogs/l1` setting `jenisAktivitas: "Hack"` or `shTerbit: -5` -> DENIED.
12. **Path ID Poisoning** on `/dailyLogs/bad$id!!` create -> DENIED.
