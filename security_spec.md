# MY LIFE OS Security Specification

## 1. Data Invariants
- All user data (`/users/{userId}` and subcollections `tasks`, `transactions`, `budgets`, `events`, `notes`, `goals`, `habits`) is strictly private to the authenticated, email-verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
- Document IDs in single-document operations must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
- `ownerId` (or `uid` on `/users/{userId}`) must equal `request.auth.uid` on creation and remain immutable on updates.
- `createdAt` must equal `request.time` on creation and remain immutable on updates; `updatedAt` must equal `request.time` on creation and updates.
- All string fields are strictly bounded by `.size()` limits; arrays (`completedDates`, `milestones`, `attachments`) are bounded by `.size()`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read on `/users/userA/tasks/t1` -> PERMISSION_DENIED
2. Cross-user read on `/users/userB/transactions/tx1` by `userA` -> PERMISSION_DENIED
3. Unverified email write on `/users/userA/tasks/t1` -> PERMISSION_DENIED
4. Shadow field injection (`isAdmin: true`) on `/users/userA/tasks/t1` -> PERMISSION_DENIED
5. Owner spoofing (`ownerId: "userB"`) on create by `userA` -> PERMISSION_DENIED
6. Client-forged `createdAt` timestamp on create -> PERMISSION_DENIED
7. Mutating `ownerId` on update -> PERMISSION_DENIED
8. Mutating `createdAt` on update -> PERMISSION_DENIED
9. Negative transaction amount (`amount: -100`) -> PERMISSION_DENIED
10. Oversized 10KB title string (`title: "a" * 10000`) -> PERMISSION_DENIED
11. Invalid doc ID (`../../bad`) -> PERMISSION_DENIED
12. Unbounded `completedDates` array (> 400 items) -> PERMISSION_DENIED
