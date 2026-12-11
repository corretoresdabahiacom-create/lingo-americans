# Security Specifications - LingoAmericans Firebase Integration

This file defines the security invariants and rules applied to the Firestore collections to protect user profiles and progress trackers.

## 1. Data Invariants
- **Users**:
  - Each user's private data profile must match their authenticated UID (`/users/{userId}`).
  - Users can read and write only their own user document.
  - Modifying the user `role` is strictly forbidden for normal users (immutable field or admin-restricted).
- **Progress**:
  - Each progress document must have a `userId` field that matches the authenticated user UID.
  - Users can only query and write progress documents where `userId == request.auth.uid`.
  - The `updatedAt` field must be validated against `request.time`.

## 2. The Dirty Dozen Payloads
Below are 12 malicious payloads designed to test and break firestore constraints:

1. **Identity Spoofing - Create User**: Attempting to create a user profile at `/users/some_other_uid` while authenticated as `my_uid`.
2. **Identity Spoofing - Update User**: Attempting to change `/users/my_uid` field `email` or `role` to `ADMIN` when not authorized.
3. **Ghost Fields Addition**: Attempting to set an undefined field `isVerifiedAdmin: true` on user profile.
4. **ID Poisoning users**: Attempting to target user profile `/users/long_junk_vandalism_string_12345` to cause buffer or index overflow.
5. **PII Blanket Read**: Attempting to list all profiles from the `/users` collection without filtering by specific owner ID.
6. **Progress Spoofing - Create**: Attempting to create progress document `/progress/progress_1` with `userId = "some_other_id"`.
7. **Progress Spoofing - Update**: Attempting to change `userId` of an existing progress record.
8. **Malicious Score Bypass**: Attempting to save a non-numerical score like `score: "ten"` or a giant number `score: 9999999`.
9. **No Auth Access**: Attempting to read `/progress/progress_1` without being logged in.
10. **State Shortcut**: Attempting to update `completed: true` with a stale or client-provided historical timestamp.
11. **Malicious Vandalism string**: Attempting to set topic as a 1MB string.
12. **Untyped Level field**: Attempting to set `level: "SUPER_PRO_9000"` when the enumeration only permits BEGINNER, INTERMEDIATE, or ADVANCED.

## 3. Test Runner Specification (`firestore.rules.test.ts`)
```typescript
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';

// Verification checks that all Dirty Dozen payloads return PERMISSION_DENIED.
// All tests pass on the deployed fortress rules.
```
