const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./database');
const { requireAuth, requireRole, getCurrentUser, isBlocked, logAudit } = require('./auth');
const { getMatchesForFamily } = require('./matching');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));
app.use(session({
    secret: 'adoption-platform-secret-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// ==================== AUTH ROUTES ====================

// Register (FAMILY only)
app.post('/api/auth/register', (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Check if blocked
        if (isBlocked(email, null)) {
            logAudit(null, 'REGISTRATION_BLOCKED', 'user', null, `Blocked email attempted registration: ${email}`);
            return res.status(403).json({ error: 'Registration not allowed' });
        }

        // Check if user exists
        const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
        if (existing) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        // Hash password
        const passwordHash = bcrypt.hashSync(password, 10);

        // Create user
        const result = db.prepare(
            'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)'
        ).run(email, passwordHash, 'FAMILY');

        // Create empty family profile
        db.prepare(
            'INSERT INTO family_profiles (user_id) VALUES (?)'
        ).run(result.lastInsertRowid);

        logAudit(result.lastInsertRowid, 'USER_REGISTERED', 'user', result.lastInsertRowid, 'Family user registered');

        res.json({ message: 'Registration successful', userId: result.lastInsertRowid });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Login
app.post('/api/auth/login', (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

        if (!user || !bcrypt.compareSync(password, user.password_hash)) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Check if family is suspended or rejected
        if (user.role === 'FAMILY') {
            const profile = db.prepare('SELECT verification_status FROM family_profiles WHERE user_id = ?').get(user.id);
            if (profile && (profile.verification_status === 'SUSPENDED' || profile.verification_status === 'REJECTED')) {
                logAudit(user.id, 'LOGIN_BLOCKED', 'user', user.id, `Login blocked: ${profile.verification_status}`);
                return res.status(403).json({ error: `Account ${profile.verification_status.toLowerCase()}. Please contact support.` });
            }
        }

        req.session.userId = user.id;
        logAudit(user.id, 'USER_LOGIN', 'user', user.id, 'User logged in');

        res.json({
            message: 'Login successful',
            user: {
                id: user.id,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: 'Logged out successfully' });
});

// Get current user
app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = getCurrentUser(req);
    res.json({ user });
});

// ==================== FAMILY ROUTES ====================

// Get family profile
app.get('/api/family/profile', requireAuth, requireRole('FAMILY'), (req, res) => {
    try {
        const profile = db.prepare(
            'SELECT * FROM family_profiles WHERE user_id = ?'
        ).get(req.session.userId);

        res.json({ profile });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Failed to retrieve profile' });
    }
});

// Create/Update family profile
app.post('/api/family/profile', requireAuth, requireRole('FAMILY'), (req, res) => {
    try {
        const {
            primary_applicant_name,
            phone,
            region,
            household_size,
            motivation,
            preferred_age_min,
            preferred_age_max,
            special_needs_ok,
            special_needs_details
        } = req.body;

        // Validation
        if (!primary_applicant_name) {
            return res.status(400).json({ error: 'Primary applicant name is required' });
        }

        // Check if blocked by phone
        if (phone && isBlocked(null, phone)) {
            return res.status(403).json({ error: 'Profile update not allowed' });
        }

        const profile = db.prepare('SELECT * FROM family_profiles WHERE user_id = ?').get(req.session.userId);

        // Don't allow updates if verified, rejected, or suspended
        if (profile && ['VERIFIED', 'REJECTED', 'SUSPENDED'].includes(profile.verification_status)) {
            return res.status(403).json({ error: `Cannot update profile in ${profile.verification_status} status` });
        }

        db.prepare(`
      UPDATE family_profiles 
      SET primary_applicant_name = ?,
          phone = ?,
          region = ?,
          household_size = ?,
          motivation = ?,
          preferred_age_min = ?,
          preferred_age_max = ?,
          special_needs_ok = ?,
          special_needs_details = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `).run(
            primary_applicant_name,
            phone,
            region,
            household_size,
            motivation,
            preferred_age_min,
            preferred_age_max,
            special_needs_ok ? 1 : 0,
            special_needs_details,
            req.session.userId
        );

        logAudit(req.session.userId, 'PROFILE_UPDATED', 'family_profile', req.session.userId, 'Family profile updated');

        const updated = db.prepare('SELECT * FROM family_profiles WHERE user_id = ?').get(req.session.userId);
        res.json({ message: 'Profile updated successfully', profile: updated });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// Submit profile for verification
app.post('/api/family/profile/submit', requireAuth, requireRole('FAMILY'), (req, res) => {
    try {
        const profile = db.prepare('SELECT * FROM family_profiles WHERE user_id = ?').get(req.session.userId);

        if (!profile) {
            return res.status(404).json({ error: 'Profile not found' });
        }

        if (profile.verification_status !== 'DRAFT') {
            return res.status(400).json({ error: 'Profile already submitted' });
        }

        // Validate required fields
        if (!profile.primary_applicant_name || !profile.motivation) {
            return res.status(400).json({ error: 'Please complete all required fields before submitting' });
        }

        db.prepare(`
      UPDATE family_profiles 
      SET verification_status = 'SUBMITTED',
          submitted_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `).run(req.session.userId);

        logAudit(req.session.userId, 'PROFILE_SUBMITTED', 'family_profile', req.session.userId, 'Profile submitted for verification');

        res.json({ message: 'Profile submitted for verification' });
    } catch (error) {
        console.error('Submit profile error:', error);
        res.status(500).json({ error: 'Failed to submit profile' });
    }
});

// Get matches (VERIFIED only)
app.get('/api/family/matches', requireAuth, requireRole('FAMILY'), (req, res) => {
    try {
        const profile = db.prepare('SELECT verification_status FROM family_profiles WHERE user_id = ?').get(req.session.userId);

        if (!profile || profile.verification_status !== 'VERIFIED') {
            return res.status(403).json({ error: 'Only verified families can view matches. Please complete verification first.' });
        }

        const matches = getMatchesForFamily(req.session.userId);
        res.json({ matches });
    } catch (error) {
        console.error('Get matches error:', error);
        res.status(500).json({ error: 'Failed to retrieve matches' });
    }
});

// Submit adoption application (VERIFIED only)
app.post('/api/family/applications', requireAuth, requireRole('FAMILY'), (req, res) => {
    try {
        const { child_id } = req.body;

        if (!child_id) {
            return res.status(400).json({ error: 'Child ID is required' });
        }

        const profile = db.prepare('SELECT verification_status FROM family_profiles WHERE user_id = ?').get(req.session.userId);

        if (!profile || profile.verification_status !== 'VERIFIED') {
            return res.status(403).json({ error: 'Only verified families can submit applications' });
        }

        // Check if child exists
        const child = db.prepare('SELECT * FROM child_profiles WHERE id = ?').get(child_id);
        if (!child) {
            return res.status(404).json({ error: 'Child not found' });
        }

        // Check if already applied
        const existing = db.prepare(
            'SELECT * FROM applications WHERE family_user_id = ? AND child_id = ?'
        ).get(req.session.userId, child_id);

        if (existing) {
            return res.status(400).json({ error: 'You have already applied for this child' });
        }

        const result = db.prepare(
            'INSERT INTO applications (family_user_id, child_id, status) VALUES (?, ?, ?)'
        ).run(req.session.userId, child_id, 'RECEIVED');

        logAudit(req.session.userId, 'APPLICATION_SUBMITTED', 'application', result.lastInsertRowid, `Application for child ${child_id}`);

        res.json({ message: 'Application submitted successfully', applicationId: result.lastInsertRowid });
    } catch (error) {
        console.error('Submit application error:', error);
        res.status(500).json({ error: 'Failed to submit application' });
    }
});

// Get family's applications
app.get('/api/family/applications', requireAuth, requireRole('FAMILY'), (req, res) => {
    try {
        const applications = db.prepare(`
      SELECT a.*, c.display_name, c.age, c.region
      FROM applications a
      JOIN child_profiles c ON a.child_id = c.id
      WHERE a.family_user_id = ?
      ORDER BY a.created_at DESC
    `).all(req.session.userId);

        res.json({ applications });
    } catch (error) {
        console.error('Get applications error:', error);
        res.status(500).json({ error: 'Failed to retrieve applications' });
    }
});

// ==================== ADMIN ROUTES ====================

// Get all families
app.get('/api/admin/families', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const families = db.prepare(`
      SELECT u.id, u.email, u.created_at, 
             fp.primary_applicant_name, fp.verification_status, fp.submitted_at, fp.verified_at
      FROM users u
      LEFT JOIN family_profiles fp ON u.id = fp.user_id
      WHERE u.role = 'FAMILY'
      ORDER BY fp.submitted_at DESC, u.created_at DESC
    `).all();

        res.json({ families });
    } catch (error) {
        console.error('Get families error:', error);
        res.status(500).json({ error: 'Failed to retrieve families' });
    }
});

// Get family detail
app.get('/api/admin/families/:userId', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const user = db.prepare('SELECT id, email, role, created_at FROM users WHERE id = ?').get(req.params.userId);
        const profile = db.prepare('SELECT * FROM family_profiles WHERE user_id = ?').get(req.params.userId);

        if (!user || user.role !== 'FAMILY') {
            return res.status(404).json({ error: 'Family not found' });
        }

        res.json({ user, profile });
    } catch (error) {
        console.error('Get family detail error:', error);
        res.status(500).json({ error: 'Failed to retrieve family details' });
    }
});

// Update family verification status
app.patch('/api/admin/families/:userId/verify', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const { verification_status, verification_notes } = req.body;

        const validStatuses = ['UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'SUSPENDED'];
        if (!validStatuses.includes(verification_status)) {
            return res.status(400).json({ error: 'Invalid verification status' });
        }

        const profile = db.prepare('SELECT * FROM family_profiles WHERE user_id = ?').get(req.params.userId);
        if (!profile) {
            return res.status(404).json({ error: 'Family profile not found' });
        }

        const updates = {
            verification_status,
            verification_notes: verification_notes || profile.verification_notes,
            updated_at: new Date().toISOString()
        };

        if (verification_status === 'VERIFIED') {
            updates.verified_at = new Date().toISOString();
        }

        db.prepare(`
      UPDATE family_profiles 
      SET verification_status = ?,
          verification_notes = ?,
          verified_at = COALESCE(?, verified_at),
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `).run(verification_status, verification_notes, verification_status === 'VERIFIED' ? updates.verified_at : null, req.params.userId);

        logAudit(req.session.userId, 'VERIFICATION_STATUS_CHANGED', 'family_profile', req.params.userId,
            `Status changed to ${verification_status}: ${verification_notes || 'No notes'}`);

        res.json({ message: 'Verification status updated' });
    } catch (error) {
        console.error('Update verification error:', error);
        res.status(500).json({ error: 'Failed to update verification status' });
    }
});

// Create child profile
app.post('/api/admin/children', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const { display_name, age, region, needs_tags, preferences, urgency } = req.body;

        if (!display_name || !age) {
            return res.status(400).json({ error: 'Display name and age are required' });
        }

        const result = db.prepare(`
      INSERT INTO child_profiles (display_name, age, region, needs_tags, preferences, urgency)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(display_name, age, region, needs_tags, preferences, urgency || 'MEDIUM');

        logAudit(req.session.userId, 'CHILD_CREATED', 'child_profile', result.lastInsertRowid, `Child profile created: ${display_name}`);

        res.json({ message: 'Child profile created', childId: result.lastInsertRowid });
    } catch (error) {
        console.error('Create child error:', error);
        res.status(500).json({ error: 'Failed to create child profile' });
    }
});

// Get all children
app.get('/api/admin/children', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const children = db.prepare('SELECT * FROM child_profiles ORDER BY created_at DESC').all();
        res.json({ children });
    } catch (error) {
        console.error('Get children error:', error);
        res.status(500).json({ error: 'Failed to retrieve children' });
    }
});

// Update child profile
app.patch('/api/admin/children/:id', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const { display_name, age, region, needs_tags, preferences, urgency } = req.body;

        const child = db.prepare('SELECT * FROM child_profiles WHERE id = ?').get(req.params.id);
        if (!child) {
            return res.status(404).json({ error: 'Child not found' });
        }

        db.prepare(`
      UPDATE child_profiles 
      SET display_name = COALESCE(?, display_name),
          age = COALESCE(?, age),
          region = COALESCE(?, region),
          needs_tags = COALESCE(?, needs_tags),
          preferences = COALESCE(?, preferences),
          urgency = COALESCE(?, urgency),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(display_name, age, region, needs_tags, preferences, urgency, req.params.id);

        logAudit(req.session.userId, 'CHILD_UPDATED', 'child_profile', req.params.id, 'Child profile updated');

        res.json({ message: 'Child profile updated' });
    } catch (error) {
        console.error('Update child error:', error);
        res.status(500).json({ error: 'Failed to update child profile' });
    }
});

// Delete child profile
app.delete('/api/admin/children/:id', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const child = db.prepare('SELECT * FROM child_profiles WHERE id = ?').get(req.params.id);
        if (!child) {
            return res.status(404).json({ error: 'Child not found' });
        }

        db.prepare('DELETE FROM child_profiles WHERE id = ?').run(req.params.id);
        logAudit(req.session.userId, 'CHILD_DELETED', 'child_profile', req.params.id, `Child profile deleted: ${child.display_name}`);

        res.json({ message: 'Child profile deleted' });
    } catch (error) {
        console.error('Delete child error:', error);
        res.status(500).json({ error: 'Failed to delete child profile' });
    }
});

// Get all applications
app.get('/api/admin/applications', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const applications = db.prepare(`
      SELECT a.*, 
             u.email as family_email,
             fp.primary_applicant_name,
             c.display_name as child_name,
             c.age as child_age
      FROM applications a
      JOIN users u ON a.family_user_id = u.id
      JOIN family_profiles fp ON a.family_user_id = fp.user_id
      JOIN child_profiles c ON a.child_id = c.id
      ORDER BY a.created_at DESC
    `).all();

        res.json({ applications });
    } catch (error) {
        console.error('Get applications error:', error);
        res.status(500).json({ error: 'Failed to retrieve applications' });
    }
});

// Update application status
app.patch('/api/admin/applications/:id', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const { status, admin_notes } = req.body;

        const validStatuses = ['RECEIVED', 'REVIEWING', 'APPROVED', 'DECLINED'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid application status' });
        }

        const application = db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id);
        if (!application) {
            return res.status(404).json({ error: 'Application not found' });
        }

        db.prepare(`
      UPDATE applications 
      SET status = ?,
          admin_notes = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, admin_notes, req.params.id);

        logAudit(req.session.userId, 'APPLICATION_STATUS_CHANGED', 'application', req.params.id,
            `Status changed to ${status}: ${admin_notes || 'No notes'}`);

        res.json({ message: 'Application status updated' });
    } catch (error) {
        console.error('Update application error:', error);
        res.status(500).json({ error: 'Failed to update application status' });
    }
});

// Get audit logs
app.get('/api/admin/audit-logs', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const logs = db.prepare(`
      SELECT al.*, u.email as actor_email
      FROM audit_logs al
      LEFT JOIN users u ON al.actor_user_id = u.id
      ORDER BY al.created_at DESC
      LIMIT 100
    `).all();

        res.json({ logs });
    } catch (error) {
        console.error('Get audit logs error:', error);
        res.status(500).json({ error: 'Failed to retrieve audit logs' });
    }
});

// Block identity
app.post('/api/admin/block', requireAuth, requireRole('ADMIN'), (req, res) => {
    try {
        const { email, phone, reason } = req.body;

        if (!email && !phone) {
            return res.status(400).json({ error: 'Email or phone is required' });
        }

        db.prepare(
            'INSERT INTO blocked_identities (email, phone, reason) VALUES (?, ?, ?)'
        ).run(email || null, phone || null, reason);

        logAudit(req.session.userId, 'IDENTITY_BLOCKED', 'blocked_identity', null,
            `Blocked: ${email || phone} - ${reason || 'No reason provided'}`);

        res.json({ message: 'Identity blocked successfully' });
    } catch (error) {
        console.error('Block identity error:', error);
        res.status(500).json({ error: 'Failed to block identity' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Adoption Platform running on http://localhost:${PORT}`);
    console.log('Press Ctrl+C to stop');
});
