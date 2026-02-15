const db = require('./database');

/**
 * Calculate match score between a family and a child
 * Returns score (0-100) and reasons array
 */
function calculateMatch(familyProfile, childProfile) {
    let score = 0;
    const reasons = [];
    const penalties = [];

    // Hard constraint: Age range
    if (familyProfile.preferred_age_min !== null && familyProfile.preferred_age_max !== null) {
        if (childProfile.age >= familyProfile.preferred_age_min && childProfile.age <= familyProfile.preferred_age_max) {
            score += 40;
            reasons.push(`Age ${childProfile.age} is within preferred range (${familyProfile.preferred_age_min}-${familyProfile.preferred_age_max})`);
        } else {
            penalties.push(`Age ${childProfile.age} is outside preferred range (${familyProfile.preferred_age_min}-${familyProfile.preferred_age_max})`);
            score -= 30;
        }
    } else {
        score += 20; // Partial credit if no age preference specified
        reasons.push('No age preference specified');
    }

    // Special needs compatibility
    const childNeedsTags = childProfile.needs_tags ? childProfile.needs_tags.toLowerCase() : '';
    const hasSpecialNeeds = childNeedsTags.includes('medical') ||
        childNeedsTags.includes('disability') ||
        childNeedsTags.includes('trauma');

    if (hasSpecialNeeds) {
        if (familyProfile.special_needs_ok) {
            score += 30;
            reasons.push('Family is willing to support special needs');
        } else {
            penalties.push('Child has special needs but family is not prepared');
            score -= 40;
        }
    } else {
        score += 10;
        reasons.push('No special needs requirements');
    }

    // Location match (soft preference)
    if (familyProfile.region && childProfile.region) {
        if (familyProfile.region.toLowerCase() === childProfile.region.toLowerCase()) {
            score += 20;
            reasons.push('Same region match');
        } else {
            score += 5;
            reasons.push('Different regions');
        }
    }

    // Urgency boost
    if (childProfile.urgency === 'HIGH') {
        score += 10;
        reasons.push('High urgency case');
    } else if (childProfile.urgency === 'MEDIUM') {
        score += 5;
    }

    // Ensure score is between 0 and 100
    score = Math.max(0, Math.min(100, score));

    return {
        score,
        reasons: [...reasons, ...penalties],
        compatible: score >= 30 // Minimum threshold for compatibility
    };
}

/**
 * Get ranked matches for a family
 */
function getMatchesForFamily(userId) {
    // Get family profile
    const familyProfile = db.prepare(
        'SELECT * FROM family_profiles WHERE user_id = ?'
    ).get(userId);

    if (!familyProfile) {
        return [];
    }

    // Get all children
    const children = db.prepare('SELECT * FROM child_profiles').all();

    // Calculate matches
    const matches = children.map(child => {
        const matchResult = calculateMatch(familyProfile, child);
        return {
            child: {
                id: child.id,
                display_name: child.display_name,
                age: child.age,
                region: child.region,
                needs_tags: child.needs_tags,
                preferences: child.preferences,
                urgency: child.urgency
            },
            score: matchResult.score,
            reasons: matchResult.reasons,
            compatible: matchResult.compatible
        };
    });

    // Sort by score descending
    matches.sort((a, b) => b.score - a.score);

    return matches;
}

module.exports = {
    calculateMatch,
    getMatchesForFamily
};
