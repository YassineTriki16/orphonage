# System Architecture — Safe Adoption Matching Platform (Lightweight)

## 1. Components
1) Client App (mobile-first web UI)
   - Family onboarding & profile
   - Child browsing (if allowed)
   - Match recommendations
   - Application submission
   - Admin review dashboard

2) Backend API
   - RBAC enforcement
   - Verification workflow state machine
   - Matching logic
   - Application workflow
   - Audit logging

3) Database (SQLite recommended for lightweight demo)
   - Users (families/admin)
   - Family profiles
   - Child profiles
   - Applications
   - Audit logs
   - Block list

## 2. Key Workflows

### Family Verification
DRAFT -> SUBMITTED -> UNDER_REVIEW -> VERIFIED or REJECTED
Optional: SUSPENDED at any time by admin.

### Matching
Compute match score using:
- Hard constraints: age range, required capabilities
- Soft preferences: location preference, optional attributes
Return reasons for score.

### Application
VERIFIED family submits request -> admin reviews -> approved/declined.

## 3. Access Control
- Server enforces RBAC for all endpoints
- Family can access only their data
- Admin has full visibility and control
- Child profile viewing restricted by verification status policy

## 4. Lightweight Implementation St
