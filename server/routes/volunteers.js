import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db.js';
import { matchVolunteers, getMatches, updateMatchStatus } from '../agents/matching.js';

const router = express.Router();

// Register a new volunteer
router.post('/', (req, res) => {
    try {
        const { name, phone, skills, latitude, longitude, location_name } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }

        const id = uuidv4();
        db.prepare(`
      INSERT INTO volunteers (id, name, phone, skills, latitude, longitude, location_name)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
            id,
            name,
            phone || null,
            JSON.stringify(skills || []),
            latitude || null,
            longitude || null,
            location_name || null
        );

        res.status(201).json({ id, name, skills, location_name });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all volunteers
router.get('/', (req, res) => {
    try {
        const volunteers = db.prepare('SELECT * FROM volunteers ORDER BY created_at DESC').all();
        // Parse skills JSON
        const parsed = volunteers.map(v => ({
            ...v,
            skills: JSON.parse(v.skills || '[]')
        }));
        res.json(parsed);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get matches
router.get('/matches', (req, res) => {
    try {
        const status = req.query.status || null;
        const matches = getMatches(status);
        res.json(matches);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Trigger matching
router.post('/match', async (req, res) => {
    try {
        const matches = await matchVolunteers();
        res.json({ success: true, matches });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update match status
router.patch('/matches/:id', (req, res) => {
    try {
        const { status } = req.body;
        updateMatchStatus(req.params.id, status);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update volunteer availability
router.patch('/:id', (req, res) => {
    try {
        const { availability } = req.body;
        db.prepare('UPDATE volunteers SET availability = ? WHERE id = ?').run(availability, req.params.id);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
