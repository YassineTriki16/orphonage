# Safe Adoption Matching Platform

A lightweight, secure platform for matching children with adoptive families.

## Features
- **Family Profiles**: Registration, profile management, and verification workflow.
- **Admin Dashboard**: Verification review, child profile management, and audit logging.
- **Matching System**: Compatibility scoring based on age, needs, and preferences.
- **Safety**: Role-based access control, background check placeholders, and blocked list support.

## Setup & Run

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Initialize Database**:
   ```bash
   npm run seed
   ```
   This creates the SQLite database and populates it with sample data.

3. **Start Server**:
   ```bash
   npm start
   ```

4. **Access Application**:
   Open [http://localhost:3000](http://localhost:3000) in your browser.
   (If port 3000 is in use, verify the port in the console output, e.g., `http://localhost:3001`)

## Demo Credentials

### Admin
- **Email**: `admin@adoption.org`
- **Password**: `admin123`

### Families
1. **Verified Family** (Can view matches & apply):
   - `johnson@email.com` / `family123`
2. **Submitted Family** (Awaiting review):
   - `martinez@email.com` / `family123`
3. **Draft Family** (Incomplete profile):
   - `davis@email.com` / `family123`

## Project Structure
- `src/`: Backend source code
  - `server.js`: Express server and API routes
  - `database.js`: SQLite schema and connection
  - `auth.js`: Authentication and RBAC middleware
  - `matching.js`: Matching algorithm logic
- `public/`: Frontend static files
  - `index.html`: Login/Register
  - `dashboard.html`: Family interface
  - `admin.html`: Admin interface
  - `style.css`: Styles
  - `app.js`: Shared JS

## Verification Workflow
1. Family registers and fills profile (Status: **DRAFT**).
2. Family submits profile (Status: **SUBMITTED**).
3. Admin reviews profile in dashboard (Status: **UNDER_REVIEW**).
4. Admin approves (Status: **VERIFIED**) or rejects (Status: **REJECTED**).
5. Only **VERIFIED** families can see child matches and apply.

## License
MIT
