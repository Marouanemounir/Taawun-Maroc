import db from '../db.js';
import { v4 as uuidv4 } from 'uuid';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export async function seedDatabase() {
    console.log('🌱 Seeding database with mock data...');

    // Check if already seeded
    const existingNeeds = db.prepare('SELECT COUNT(*) as count FROM needs').get();
    if (existingNeeds.count > 0) {
        console.log('📦 Database already has data, skipping seed.');
        return;
    }

    // Load mock data
    const mockNeeds = JSON.parse(readFileSync(join(__dirname, 'mockNeeds.json'), 'utf-8'));
    const mockVolunteers = JSON.parse(readFileSync(join(__dirname, 'mockVolunteers.json'), 'utf-8'));

    // Insert volunteers
    const volStmt = db.prepare(`
    INSERT INTO volunteers (id, name, phone, skills, latitude, longitude, location_name)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

    for (const vol of mockVolunteers) {
        volStmt.run(
            uuidv4(),
            vol.name,
            vol.phone,
            JSON.stringify(vol.skills),
            vol.latitude,
            vol.longitude,
            vol.location_name
        );
    }
    console.log(`✅ Inserted ${mockVolunteers.length} volunteers`);

    // Insert needs with simulated processing
    const needStmt = db.prepare(`
    INSERT INTO needs (
      id, original_text, translated_text, type, location_name,
      latitude, longitude, urgency, quantity, status, priority_score, processed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'processed', ?, datetime('now'))
  `);

    // Map of extracted data for mock needs
    const needsData = [
        { type: 'food', urgency: 8, quantity: '15 families' },
        { type: 'medicine', urgency: 9, quantity: '3 elderly diabetics' },
        { type: 'rescue', urgency: 10, quantity: 'people trapped' },
        { type: 'shelter', urgency: 8, quantity: '20 families' },
        { type: 'medicine', urgency: 10, quantity: '1 pregnant woman' },
        { type: 'volunteers', urgency: 6, quantity: 'distribution help' },
        { type: 'supplies', urgency: 7, quantity: 'school supplies + tents' },
        { type: 'medicine', urgency: 9, quantity: 'first aid for injured' },
        { type: 'rescue', urgency: 10, quantity: 'helicopter evacuation' },
        { type: 'water', urgency: 9, quantity: 'entire village' },
        { type: 'medicine', urgency: 9, quantity: 'heart medication' },
        { type: 'rescue', urgency: 7, quantity: 'road clearing' },
        { type: 'rescue', urgency: 9, quantity: 'boats needed' },
        { type: 'rescue', urgency: 10, quantity: 'rooftop rescue' },
        { type: 'supplies', urgency: 8, quantity: 'blankets, warm clothes' },
        { type: 'supplies', urgency: 8, quantity: 'generators' },
        { type: 'rescue', urgency: 7, quantity: 'mountain village' },
        { type: 'food', urgency: 9, quantity: 'baby milk, 8 infants' },
        { type: 'shelter', urgency: 7, quantity: 'additional tents' },
        { type: 'rescue', urgency: 10, quantity: '1 elderly trapped 2 days' }
    ];

    for (let i = 0; i < mockNeeds.length; i++) {
        const need = mockNeeds[i];
        const data = needsData[i];
        needStmt.run(
            uuidv4(),
            need.text,
            need.text, // Use same as translated for mock
            data.type,
            need.location_name,
            need.latitude,
            need.longitude,
            data.urgency,
            data.quantity,
            data.urgency // Use urgency as initial priority
        );
    }
    console.log(`✅ Inserted ${mockNeeds.length} needs`);

    console.log('🎉 Database seeding complete!');
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
    seedDatabase();
}
