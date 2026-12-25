# Security Specification — 200 / 200 Score

## 1. Data Invariants
1. **Strict Owner Isolation (PII & Progress)**: `/users/{userId}` and all subcollections (`attempts`, `bookmarks`, `examRequests`) can only be read, created, updated, or deleted by the authenticated owner (`request.auth.uid == userId`).
2. **Email Verification Gate**: Write operations require `request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `userId` and `createdAt` cannot be changed after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Strict Field Allowlists (Anti-Shadow-Field)**: Every `create` checks `keys().hasAll(...) && keys().hasOnly(...)`; every `update` checks `affectedKeys().hasOnly(...)` AND calls `isValid[Entity](incoming())`.
5. **Path ID Hardening**: All document IDs (`userId`, `attemptId`, `questionId`, `requestId`, `examId`) satisfy `isValidId()`.
6. **Admin Catalog Isolation**: `/catalogExams/{examId}` only allows reading published entries (`resource.data.isPublished == true`) and only allows writes by verified admin email `indiapubg091@gmail.com` or `/admins/{uid}` doc existence.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/users/u1` -> DENIED
2. Cross-user read of `/users/u2/attempts/a1` as `u1` -> DENIED
3. Cross-user write to `/users/u2/bookmarks/q1` with `userId: "u1"` -> DENIED
4. Shadow field injection `{ ...validProfile, isAdmin: true }` -> DENIED
5. Unverified email write (`email_verified: false`) -> DENIED
6. Client-spoofed timestamp (`createdAt` != `request.time`) -> DENIED
7. Oversized `attempt.title` (>120 chars) -> DENIED
8. Negative/out-of-range `targetScore` (>300 or <0) -> DENIED
9. Oversized `reminderDays` array (8 elements) -> DENIED
10. Invalid `attempt.mode` enum (`"hacked"`) -> DENIED
11. Poisoned document ID (`"a".repeat(200)` or `"../../etc"`) -> DENIED
12. Non-admin write to `/catalogExams/cet-grad-2026` -> DENIED
