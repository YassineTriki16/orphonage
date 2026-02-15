# Testing Guide - Safe Adoption Platform

Follow these steps to test the core features of the platform.

**Base URL**: `http://localhost:3000` (or `http://localhost:3001` if 3000 was in use)

---

## 1. Admin Workflow (Child Management & Verification)

**Goal**: Create a child profile and verify a family.

1. **Login as Admin**:
   - Email: `admin@adoption.org`
   - Password: `admin123`
2. **Create a Child Profile**:
   - Go to the **Children** tab.
   - Click **+ Create New Child Profile**.
   - Enter:
     - Name: "Test Child"
     - Age: 8
     - Region: "California"
     - Urgency: "High"
   - Click **Create Profile**. You should see the new child in the list.
3. **Verify a Family**:
   - Go to the **Families** tab.
   - You should see "Martinez" (Status: `SUBMITTED`) or create a new one (see Section 2).
   - Click **Review**.
   - Change Status to **VERIFIED**.
   - Add Note: "Background check passed."
   - Click **Update Status**. The badge should change to green `VERIFIED`.
4. **View Audit Log**:
   - Go to the **Audit Log** tab.
   - Verify that your actions (Child Created, Verification Updated) are listed.

---

## 2. Family Workflow (Registration to Application)

**Goal**: Register, get verified, match, and apply.

1. **Register New Family**:
   - Open an Incognito window (or logout).
   - Click **Register as Family** on the login page.
   - Email: `newfamily@test.com`
   - Password: `password123`
   - Click **Register**, then **Login** with these credentials.
2. **Complete Profile**:
   - You start in **DRAFT** status.
   - Enter details:
     - Name: "The Test Family"
     - Region: "California" (Matches the child above for better score)
     - Motivation: "We want to adopt."
     - Age Range: 5 - 10
   - Click **Save Profile**.
3. **Submit for Verification**:
   - Click **Submit for Verification**.
   - Status changes to **SUBMITTED**.
   - *Note: You cannot edit your profile while submitted.*
   - *Check Test*: Try to click "Compatible Children". It should be empty or show a message that you are not verified.
4. **Get Verified (Admin Step)**:
   - *Switch to Admin window*.
   - Find `newfamily@test.com` in **Families** tab.
   - Set status to **VERIFIED**.
5. **View Matches**:
   - *Switch back to Family window* and refresh.
   - Status is now **VERIFIED**.
   - Section **Compatible Children** should appear.
   - You should see "Test Child" (created in Step 1) with a match score (high score if regions match).
6. **Apply for Adoption**:
   - Click **Apply for Adoption** on the child card.
   - Go to **Your Applications** section to see the status `RECEIVED`.

---

## 3. Adoption Processing (Admin)

**Goal**: Approve an adoption application.

1. **Review Application**:
   - *Switch to Admin window*.
   - Go to **Applications** tab.
   - Find the application from "The Test Family" for "Test Child".
   - Select **REVIEWING** in the dropdown and click **Update**.
   - Later, select **APPROVED** and add note "Home visit successful". Click **Update**.
2. **User Feedback**:
   - *Switch to Family window* and refresh.
   - The application status should show `APPROVED`.

---

## 4. Safety Checks (Edge Cases)

**Goal**: Verify security and blocking.

1. **Blocked Email**:
   - Try to register with `blocked@example.com` / `anypassword`.
   - Result: Should see error "Registration not allowed".
2. **Unverified Access**:
   - As a profile in `DRAFT` or `SUBMITTED` state, try to access `/api/family/matches` directly in browser address bar.
   - Result: Should return JSON error `{"error": "Only verified families..."}`.
3. **Rejected User**:
   - As Admin, set a family's status to `REJECTED`.
   - User tries to login.
   - Result: "Account rejected. Please contact support."
