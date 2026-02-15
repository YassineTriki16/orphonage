const bcrypt = require('bcryptjs');
const db = require('./database');

console.log('Seeding database...');

// Clear existing data (except schema)
db.prepare('DELETE FROM audit_logs').run();
db.prepare('DELETE FROM applications').run();
db.prepare('DELETE FROM child_profiles').run();
db.prepare('DELETE FROM family_profiles').run();
db.prepare('DELETE FROM blocked_identities').run();
db.prepare('DELETE FROM users').run();

// Create admin user
const adminPassword = bcrypt.hashSync('admin123', 10);
const adminResult = db.prepare(
    'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)'
).run('admin@adoption.org', adminPassword, 'ADMIN');

console.log('✓ Admin user created: admin@adoption.org / admin123');

// Create sample family users
const family1Password = bcrypt.hashSync('family123', 10);
const family1Result = db.prepare(
    'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)'
).run('johnson@email.com', family1Password, 'FAMILY');

db.prepare(`
  INSERT INTO family_profiles (
    user_id, primary_applicant_name, phone, region, household_size, 
    motivation, preferred_age_min, preferred_age_max, 
    special_needs_ok, special_needs_details, verification_status
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
    family1Result.lastInsertRowid,
    'Sarah and Michael Johnson',
    '555-0101',
    'California',
    4,
    'We have always dreamed of expanding our family through adoption and providing a loving home to a child in need.',
    5,
    10,
    1,
    'We have experience with children with ADHD and learning disabilities. Our home is wheelchair accessible.',
    'VERIFIED'
);

console.log('✓ Family 1 created: johnson@email.com / family123 (VERIFIED)');

const family2Password = bcrypt.hashSync('family123', 10);
const family2Result = db.prepare(
    'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)'
).run('martinez@email.com', family2Password, 'FAMILY');

db.prepare(`
  INSERT INTO family_profiles (
    user_id, primary_applicant_name, phone, region, household_size, 
    motivation, preferred_age_min, preferred_age_max, 
    special_needs_ok, verification_status, submitted_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
`).run(
    family2Result.lastInsertRowid,
    'Carlos and Elena Martinez',
    '555-0102',
    'Texas',
    3,
    'As educators, we understand the importance of a stable, nurturing environment for children.',
    3,
    8,
    0,
    'SUBMITTED'
);

console.log('✓ Family 2 created: martinez@email.com / family123 (SUBMITTED - awaiting review)');

const family3Password = bcrypt.hashSync('family123', 10);
const family3Result = db.prepare(
    'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)'
).run('davis@email.com', family3Password, 'FAMILY');

db.prepare(`
  INSERT INTO family_profiles (
    user_id, primary_applicant_name, phone, region, household_size, 
    motivation, preferred_age_min, preferred_age_max, 
    special_needs_ok, verification_status
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
    family3Result.lastInsertRowid,
    'Jennifer Davis',
    '555-0103',
    'New York',
    2,
    'I want to provide a loving home to a child.',
    0,
    5,
    1,
    'DRAFT'
);

console.log('✓ Family 3 created: davis@email.com / family123 (DRAFT - profile incomplete)');

// Create sample children
db.prepare(`
  INSERT INTO child_profiles (display_name, age, region, needs_tags, preferences, urgency)
  VALUES (?, ?, ?, ?, ?, ?)
`).run(
    'Emma',
    7,
    'California',
    'trauma-informed care, therapy support',
    'Loves animals, enjoys reading, prefers quiet environments',
    'HIGH'
);

db.prepare(`
  INSERT INTO child_profiles (display_name, age, region, needs_tags, preferences, urgency)
  VALUES (?, ?, ?, ?, ?, ?)
`).run(
    'Lucas',
    5,
    'Texas',
    'medical support, disability support',
    'Needs wheelchair accessibility, loves music and art',
    'MEDIUM'
);

db.prepare(`
  INSERT INTO child_profiles (display_name, age, region, needs_tags, preferences, urgency)
  VALUES (?, ?, ?, ?, ?, ?)
`).run(
    'Sophia',
    10,
    'New York',
    'none',
    'Active child, enjoys sports and outdoor activities, has a younger sibling',
    'MEDIUM'
);

db.prepare(`
  INSERT INTO child_profiles (display_name, age, region, needs_tags, preferences, urgency)
  VALUES (?, ?, ?, ?, ?, ?)
`).run(
    'Noah',
    3,
    'California',
    'none',
    'Very young, needs patient and experienced caregivers',
    'LOW'
);

db.prepare(`
  INSERT INTO child_profiles (display_name, age, region, needs_tags, preferences, urgency)
  VALUES (?, ?, ?, ?, ?, ?)
`).run(
    'Olivia',
    12,
    'Florida',
    'trauma-informed care',
    'Teenager, needs understanding family, interested in technology',
    'MEDIUM'
);

console.log('✓ Created 5 sample child profiles');

// Create sample application from verified family
db.prepare(`
  INSERT INTO applications (family_user_id, child_id, status, admin_notes)
  VALUES (?, ?, ?, ?)
`).run(
    family1Result.lastInsertRowid,
    1, // Emma
    'REVIEWING',
    'Initial review completed. Scheduling home visit.'
);

console.log('✓ Created sample application');

// Add sample blocked identity
db.prepare(
    'INSERT INTO blocked_identities (email, reason) VALUES (?, ?)'
).run('blocked@example.com', 'Failed background check - criminal record');

console.log('✓ Added sample blocked identity');

// Add audit log entries
db.prepare(
    'INSERT INTO audit_logs (actor_user_id, action_type, entity_type, entity_id, notes) VALUES (?, ?, ?, ?, ?)'
).run(adminResult.lastInsertRowid, 'SYSTEM_SEED', 'database', null, 'Database seeded with initial data');

console.log('\n=== Seed Complete ===');
console.log('\nLogin Credentials:');
console.log('------------------');
console.log('ADMIN:');
console.log('  Email: admin@adoption.org');
console.log('  Password: admin123');
console.log('\nFAMILY ACCOUNTS:');
console.log('  1. johnson@email.com / family123 (VERIFIED - can view matches and apply)');
console.log('  2. martinez@email.com / family123 (SUBMITTED - awaiting admin review)');
console.log('  3. davis@email.com / family123 (DRAFT - needs to complete profile)');
console.log('\nChildren: 5 profiles created (Emma, Lucas, Sophia, Noah, Olivia)');
console.log('\nServer: Run "npm start" to start the application');
