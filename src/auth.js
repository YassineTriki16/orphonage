const db = require('./database');

// Middleware to check if user is authenticated
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    next();
}

// Middleware to check if user has specific role
function requireRole(role) {
    return (req, res, next) => {
        if (!req.session.userId) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        const user = db.prepare('SELECT role FROM users WHERE id = ?').get(req.session.userId);

        if (!user || user.role !== role) {
            return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
        }

        next();
    };
}

// Get current user info
function getCurrentUser(req) {
    if (!req.session.userId) {
        return null;
    }

    const user = db.prepare('SELECT id, email, role, created_at FROM users WHERE id = ?').get(req.session.userId);
    return user;
}

// Check if identity is blocked
function isBlocked(email, phone) {
    const blocked = db.prepare(
        'SELECT * FROM blocked_identities WHERE email = ? OR phone = ?'
    ).get(email, phone || null);

    return !!blocked;
}

// Log audit event
function logAudit(actorUserId, actionType, entityType, entityId, notes) {
    db.prepare(
        'INSERT INTO audit_logs (actor_user_id, action_type, entity_type, entity_id, notes) VALUES (?, ?, ?, ?, ?)'
    ).run(actorUserId, actionType, entityType, entityId, notes);
}

module.exports = {
    requireAuth,
    requireRole,
    getCurrentUser,
    isBlocked,
    logAudit
};
