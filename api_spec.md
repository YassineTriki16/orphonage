# API Specification — Adoption Platform (Lightweight)

Base: /api

## Auth
### POST /api/auth/register (FAMILY)
{ "email": "...", "password": "..." }

### POST /api/auth/login
{ "email": "...", "password": "..." }

### GET /api/auth/me
Returns current user info + role.

---

## Family Profile (FAMILY)
### GET /api/family/profile
### POST /api/family/profile
### PATCH /api/family/profile
### POST /api/family/profile/submit
Moves DRAFT -> SUBMITTED

### GET /api/family/matches
Returns ranked children list + match reasons (policy: only VERIFIED can access)

### POST /api/family/applications
(VERIFIED only)
{ "child_id": "..." }

### GET /api/family/applications
List family’s applications

---

## Child Profiles (ADMIN)
### POST /api/admin/children
### GET /api/admin/children
### GET /api/admin/children/:id
### PATCH /api/admin/children/:id
### DELETE /api/admin/children/:id (optional)

(If families are allowed to view children)
### GET /api/children
Returns list based on access policy.

---

## Verification (ADMIN)
### GET /api/admin/families
List families + verification status

### GET /api/admin/families/:user_id
View family profi
