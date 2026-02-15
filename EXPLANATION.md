# System Explanation

## 1. Verification Workflow Implementation
The verification workflow is implemented as a state machine in the `family_profiles` table, enforced by the Admin API.

- **States**: `DRAFT` -> `SUBMITTED` -> `UNDER_REVIEW` -> `VERIFIED` / `REJECTED` (+ `SUSPENDED`).
- **Transitions**:
  - `FAMILY` role can transition `DRAFT` -> `SUBMITTED` via `POST /api/family/profile/submit`.
  - `ADMIN` role can transition any state to `UNDER_REVIEW`, `VERIFIED`, `REJECTED`, or `SUSPENDED` via `PATCH /api/admin/families/:id/verify`.
- **Enforcement**:
  - Middleware `requireRole('ADMIN')` protects verification endpoints.
  - Frontend UI adapts based on status (e.g., hiding edit buttons for `SUBMITTED` profiles).
  - Only `VERIFIED` profiles can access matches and submit applications.

## 2. Matching Logic
The matching algorithm in `src/matching.js` calculates a compatibility score (0-100) between a family and a child.

- **Scoring Factors**:
  - **Age Preference**: +40 points if child's age is within family's preferred range. (-30 penalty if outside).
  - **Special Needs**:
    - If child has needs and family is willing: +30 points.
    - If child has needs and family is NOT willing: -40 penalty (Critical mismatch).
    - If child has no needs: +10 points.
  - **Location**: +20 points for same region Match.
  - **Urgency**: Bonus points for HIGH/MEDIUM urgency children.
- **Transparency**: The API returns a list of "reasons" (e.g., "Age within range", "Region match") alongside the score, which is displayed to the user.

## 3. Safety Enforcement & RBAC
Safety is the core priority and is enforced at multiple layers:

### Role-Based Access Control (RBAC)
- **Middleware**: `src/auth.js` exports `requireRole(role)` which checks the session's user role against the database before every protected route.
- **Server-Side Checks**: Even if a user bypasses the UI, the API rejects unauthorized actions (e.g., `family_profiles` table check ensures only `VERIFIED` users can call `getMatches`).
- **Data Isolation**: Families can only access their own profile data (`WHERE user_id = ?`). Admins have full access.

### Blocked Identities
- A `blocked_identities` table stores hashed emails/phones of dangerous individuals.
- **Registration Check**: `POST /api/auth/register` checks this table before creating a user.
- **Login Check**: Accounts can be `SUSPENDED` or `REJECTED` instantly by Admin, preventing further access.

### Audit Logging
- All critical actions (Verification change, Application submission, Profile update) are logged to `audit_logs` with `actor_id`, `action_type`, and `timestamp`.
- This ensures accountability and traceability for all decisions.

## 4. Lightweight Architecture
- **Tech Stack**: Node.js + Express + SQLite + Vanilla HTML/CSS/JS.
- **No Build Step**: Static files are served directly.
- **Minimal Dependencies**: Only `express`, `sqlite3`, `bcryptjs`.
- **Git Friendly**: `node_modules` and `*.db` are gitignored.
