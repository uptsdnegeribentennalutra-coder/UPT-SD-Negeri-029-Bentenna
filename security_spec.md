# Security Specification — Survei Kepuasan Orang Tua UPT SD Negeri 029 Bentenna 2026

## 1. Data Invariants

1. **Public Write-Only Survey Intake (`survey_responses/{responseId}`)**:
   - Parents/guardians open the official link without requiring Google login (supporting anonymous participation as required by the school instrument: *"Identitas responden tidak wajib dicantumkan"*).
   - Public clients may **only `create`** documents in `survey_responses/{responseId}` if `responseId` matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars), every required field is present, no unknown/shadow fields exist (`hasOnly`), all 25 Likert scores (`q1`–`q25`) are integers between `1` and `5`, `totalSkor` is between `25` and `125`, `indeksResponden` is between `20` and `100`, all open-ended text fields respect `maxLength: 1000`, `namaOrangTua` respects `maxLength: 120`, enums strictly match allowed values, and `createdAt == request.time`.
   - Survey responses are **strictly unreadable, un-listable, and un-deletable** by non-admins, and **strictly immutable** (no `update` allowed by anyone, preserving audit integrity).
2. **Verified School Admin RBAC (`isAdmin()`)**:
   - Admin access requires `request.auth != null && request.auth.token.email_verified == true` AND either the bootstrapped school email (`uptsdnegeribentennalutra@gmail.com`) or an existing document in `/admins/$(request.auth.uid)`.
   - Only verified admins can `get`, `list`, or `delete` documents in `survey_responses`, manage `follow_up_plans`, or update `survey_settings/default`.
3. **Follow-Up Plan Integrity (`follow_up_plans/{planId}`)**:
   - Only verified admins can read, create, update, or delete follow-up plans.
   - `createdBy` must equal `request.auth.uid` on create and is immutable on update.
   - `createdAt` must equal `request.time` on create and is immutable on update; `updatedAt` must equal `request.time` on create and update.
   - Updates must strictly use `affectedKeys().hasOnly(['aspek', 'rencana', 'penanggungJawab', 'waktu', 'status', 'updatedAt'])`.
4. **Settings Integrity (`survey_settings/default`)**:
   - Only the single document `default` may be read publicly (`get` only, no `list` scraping) so the survey form knows whether intake is open and displays the current Kepala Sekolah signature metadata.
   - Only verified admins may `create` or `update` `survey_settings/default`; deletion is forbidden.
5. **Admin Registry (`admins/{adminUid}`)**:
   - Only the bootstrapped school admin may add or remove additional admin UIDs, preventing privilege escalation.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)

1. **Unauthenticated List Scrape**: Non-admin executes `list` on `/survey_responses` to read parent names and feedback.
2. **Unauthenticated Single Read**: Non-admin executes `get` on `/survey_responses/resp_001`.
3. **Shadow Field Injection on Survey Create**: Payload includes all valid survey fields plus extra field `isAdmin: true` or `verified: true`.
4. **Score Out-of-Bounds Poisoning**: Payload sets `scores.q1 = 99` or `scores.q1 = 0` or `scores.q1 = "5"`.
5. **Payload Size Exhaustion (Denial of Wallet)**: Payload sets `saranLainnya` to a 5,000-character string (> 1000 limit) or `namaOrangTua` to 500 characters (> 120 limit).
6. **ID Poisoning**: Creating `/survey_responses/invalid..id!@#` or an ID longer than 128 characters.
7. **Timestamp Forgery**: Creating a survey response with client-forged `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` (`request.time`).
8. **Survey Mutation Attempt**: Attempting `update` on an existing `/survey_responses/resp_001` even as an admin.
9. **Email Spoofing (Unverified Admin Email)**: Authenticated user with `email: 'uptsdnegeribentennalutra@gmail.com'` and `email_verified: false` attempts to list `/survey_responses`.
10. **Privilege Escalation on `/admins`**: Regular authenticated user attempts to create `/admins/{ownUid}` with `role: 'admin'`.
11. **Immutable Field Mutation on `follow_up_plans`**: Admin attempts to update `createdBy` or `createdAt` on an existing follow-up plan.
12. **Settings Collection Scraping**: Unauthenticated user attempts `list` on `/survey_settings` or `get` on `/survey_settings/other_doc`.
