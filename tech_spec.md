# Technical Specification

## 1. Roles
- ADMIN
- FAMILY

Auth:
- Simple session or JWT (choose one)
- Seed an admin user for demo

## 2. State Machines

### Verification Status (family_profile.verification_status)
- DRAFT
- SUBMITTED
- UNDER_REVIEW
- VERIFIED
- REJECTED
- SUSPENDED

Rules:
- Only ADMIN can set UNDER_REVIEW/VERIFIED/REJECTED/SUSPENDED
- FAMILY can set SUBMITTED (from DRAFT)
- VERIFIED families can apply; REJECTED/SUSPENDED cannot

### Application Status (applications.status)
- RECEIVED
- REVIEWING
- APPROVED
- DECLINED

Rules:
- Only ADMIN can change statuses

## 3. Data Model (Conceptual)

### users
- id
- email (unique)
- password_hash
- role (ADMIN/FAMILY)
- created_at

### family_profiles
- id
- user_id (FK -> users)
- primary_applicant_name
- phone
- region
- household_size
- motivation
- preferred_age_min
- preferred_age_max
- special_needs_ok (bool)
- special_needs_details
- verification_status
- verification_notes (admin only)
- submitted_at
- verified_at
- created_at
- updated_at

### child_profiles
- id
- display_name (pseudonym)
- age
- region
- needs_tags (comma list or join table)
- preferences (text)
- urgency (LOW/MEDIUM/HIGH)
- created_at
- updated_at

### applications
- id
- family_user_id (FK -> users)
- child_id (FK -> child_profiles)
- status
- admin_notes
- created_at
- updated_at

### audit_logs
- id
- actor_user_id
- action_type
- entity_type
- entity_id
- notes
- created_at

### blocked_identities
- id
- email (optional)
- p
