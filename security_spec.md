# LifeSync AI Firestore Security Specification

## 1. Data Invariants

1. **Strict Multi-Tenant Isolation**: Every personal subcollection under `/users/{userId}/...` is exclusively readable and writable by `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. **PII Containment**: User email, city, and preferences on `/users/{userId}` can never be read or listed by other authenticated users.
3. **Immutable Ownership & Timestamps**: `ownerId` / `uid` / `authorId` and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on update.
4. **Path ID Poisoning Defense**: Every single-document path ID (`userId`, `txId`, `familyId`, etc.) must satisfy `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
5. **Family Master Gate**: Access to `/families/{familyId}/items/{itemId}` strictly verifies membership via `exists(/databases/$(database)/documents/families/$(familyId)/members/$(request.auth.uid))`.
6. **Zero Shadow Fields**: Every `create` uses `hasAll` + `hasOnly`, and every `update` uses `diff(existing()).affectedKeys().hasOnly(...)` paired with the entity validation helper.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Cross-User Read**: User B attempts `get` on `/users/userA/transactions/tx1` -> `PERMISSION_DENIED`.
2. **Cross-User List Scrape**: User B attempts `list` on `/users/userA/documents` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: User A creates `/users/userA/transactions/tx2` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: User A creates `/users/userA` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Unverified Email Bypass**: User with `email_verified: false` writes `/users/userA/tasks/t1` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: User A creates `/users/userA/tasks/t1` with backdated `createdAt` -> `PERMISSION_DENIED`.
7. **Immutable Owner Mutation**: User A updates `/users/userA/tasks/t1` changing `ownerId` -> `PERMISSION_DENIED`.
8. **Type Poisoning**: User A updates `/users/userA/transactions/tx1` setting `amount: "not-a-number"` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: User A writes `/users/userA/tasks/` with 500-char ID or invalid characters `../admin` -> `PERMISSION_DENIED`.
10. **Non-Member Family Read**: Outsider reads `/families/fam1/items/item1` -> `PERMISSION_DENIED`.
11. **Member Role Escalation**: Non-admin family member updates `/families/fam1/members/self` setting `role: "admin"` -> `PERMISSION_DENIED`.
12. **Vault Oversized Text DoS**: User A creates `/users/userA/documents/doc1` with `extractedText` > 8000 chars -> `PERMISSION_DENIED`.
