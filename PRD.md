# Product Requirements Document (PRD)
## Safe Adoption Matching Platform (Web or Mobile-First)

### 1. Overview
Build a lightweight website or mobile-first web app that helps match children with safe, loving families for adoption. The system must prioritize child safety by verifying adopters and preventing dangerous individuals (e.g., offenders/criminals) from adopting.

Because the project will be pushed to GitHub and downloaded by juries, the repository must be lightweight:
- minimal dependencies
- no large frameworks unless necessary
- exclude node_modules/build artifacts
- simple setup and run instructions

---

### 2. Objectives

#### Primary Goals
1. Allow families to create profiles and submit background information
2. Allow children to have profiles (age, needs, preferences)
3. Provide matching between families and children based on compatibility
4. Implement an adopter verification workflow (manual and/or automated checks)
5. Block or flag high-risk applicants and prevent them from adopting
6. Maintain a clear audit trail of verification decisions and actions
7. Deliver a small, easy-to-run repo suitable for evaluation

#### Non-Goals (Out of Scope)
- Legal finalization of adoption paperwork
- Payments or fees processing
- Real-world integration with government systems (can be mocked)
- Messaging between families and children
- Social features (feeds, comments)

---

### 3. Users & Roles

#### Applicant Family (FAMILY)
- Creates and maintains a family profile
- Submits verification information and documents (metadata only in v1)
- Browses compatible children (if verified or conditionally allowed)
- Requests adoption consideration (application)

#### Case Worker / Admin (ADMIN)
- Manages children profiles
- Reviews adopter applications
- Verifies/approves/rejects families
- Reviews risk flags and makes final decisions
- Maintains audit log

Optional role (future):
- Supervisor (approval escalation)

---

### 4. Core Concepts

#### Family Profile
Information about a prospective adopter family.

#### Child Profile
Information describing a child’s needs, preferences, and requirements.

#### Verification
A workflow to ensure adopters are safe and capable (identity + background + suitability).

#### Matching
Scoring/ranking based on compatibility (preferences + constraints + needs).

---

### 5. Functional Requirements

#### FR-1: Family Registration & Profile
Families must be able to create a profile with:

Required:
- Full name of primary applicant
- Email / phone
- Address (city/region sufficient for v1)
- Household info (household size)
- Motivation statement (short text)

Recommended:
- Preferred child age range (min/max)
- Preferred location (optional)
- Willingness to support special needs (yes/no + details)
- Experience with children (optional)
- References contact info (optional)

System must allow:
- Create, view, edit profile
- Submit profile for verification

---

#### FR-2: Child Profiles (Admin-managed)
Admins can create and manage child profiles with:

Required:
- First name (or pseudonym for privacy)
- Age
- Location (region)
- Needs tags (e.g., medical support, trauma-informed care, disability support)
- Preferences (e.g., pets ok, siblings, cultural preferences)

Optional:
- Short bio
- Photos (optional; for v1 can be omitted to keep repo small)
- Urgency level (low/medium/high)

Families can view child profiles based on access rules (see FR-6).

---

#### FR-3: Matching System
The system must generate compatibility recommendations.

Inputs:
- Family preferences (age range, special needs capability, location)
- Child needs (required capabilities)
- Hard constraints (must-match) + soft preferences (nice-to-have)

Output:
- A ranked list of compatible children for a family (or families for a child for admins)
- A match score with explanation (transparent factors)

Rules:
- Hard constraint mismatch should exclude or heavily penalize
- Provide reason codes (e.g., "age_in_range", "special_needs_supported")

---

#### FR-4: Verification Workflow (Manual + Optional Automated)
Families must go through verification statuses:

- DRAFT (profile incomplete)
- SUBMITTED (awaiting review)
- UNDER_REVIEW (admin reviewing)
- VERIFIED (approved)
- REJECTED (blocked)
- SUSPENDED (post-approval concerns)

Verification checks (v1):
- Identity verification (manual confirmation checkbox by admin)
- Background info review (criminal history self-disclosure fields; admin decision)
- Home suitability info (manual review)

Automated checks (optional v1):
- Basic rule-based risk flags based on inconsistent or high-risk answers
  (Note: no instructions for bypass; only defensive checks.)

Admins must:
- View submitted family profiles
- Approve (VERIFIED), reject (REJECTED), or request more info (stay UNDER_REVIEW)
- Provide decision notes
- Trigger SUSPENDED if concerns arise later

---

#### FR-5: Prevent Dangerous Individuals
System must prevent harmful individuals from adopting by:

- Enforcing that only VERIFIED families can submit adoption requests
- Allowing admins to reject or suspend families
- Maintaining a "blocked list" mechanism (by email/phone identifiers)
- Logging actions and reasons

This is a safety-critical feature and must be enforced server-side.

---

#### FR-6: Access Control Rules
- Families can see:
  - their own profile + verification status
  - child profiles only if:
    - VERIFIED, OR
    - admin allows limited browse in SUBMITTED/UNDER_REVIEW (choose a policy; default: VERIFIED only)

- Admin can see all families, children, applications, and logs

All role restrictions must be enforced at the API level.

---

#### FR-7: Adoption Request / Application
Families (VERIFIED only) can:
- Submit an adoption request for a specific child
- View status of their requests

Admin can:
- View all applications
- Update application status: RECEIVED → REVIEWING → APPROVED/DECLINED

---

#### FR-8: Audit Log
System must log key actions:
- profile submitted
- verification status changes
- application created
- application status changes
- blocking/suspension actions

Audit logs include:
- actor (admin/family id)
- action type
- timestamp
- notes/reason

---

#### FR-9: Error Handling & UX Feedback
Clear messages for:
- unauthorized actions
- incomplete profile submission
- verification required
- rejected/suspended accounts
- invalid data

---

### 6. Non-Functional Requirements

#### NFR-1: Lightweight Repo
Must remain small for GitHub jury download:
- minimal dependencies
- no heavy UI frameworks required
- no large assets (avoid images/videos; use placeholders)
- keep server minimal

#### NFR-2: Security & Privacy Basics
- role-based access control (RBAC)
- protect sensitive fields (do not expose private family info to other families)
- avoid displaying child full names or exact addresses
- input validation and sanitization
- no public listing of children without access rules

#### NFR-3: Reliability
- consistent verification state machine
- safe server-side enforcement of restrictions

---

### 7. Success Metrics
- Families can create profiles and submit verification
- Admin can verify/deny and see audit trail
- Matching provides ranked recommendations with transparent reasons
- Only verified families can apply
- Dangerous individuals are blocked/suspended and cannot proceed
- Repo is easy to run and lightweight

---

### 8. Acceptance Criteria
1. Family can create/edit profile and submit for verification
2. Admin can review and change verification status with notes
3. System enforces verified-only adoption requests
4. Matching returns ranked results with explanation
5. Admin can create/manage child profiles
6. RBAC prevents unauthorized access to protected actions/data
7. Audit log records key events
8. Repo remains lightweight and easy to run

End of PRD
