import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db.js';
import { processNeed, getRecentNeeds } from '../agents/ingestion.js';
import { prioritizeAllNeeds, getPrioritizedNeeds } from '../agents/prioritization.js';

const router = express.Router();

// Submit a new need
router.post('/', async (req, res) => {
    try {
        const { text, imageBase64, latitude, longitude } = req.body;

        if (!text) {
            return res.status(400).json({ error: 'Text is required' });
        }

        // Process through Agent 1 (Ingestion)
        const result = await processNeed(text, imageBase64, latitude, longitude);

        // Trigger prioritization (async, don't wait)
        prioritizeAllNeeds().catch(console.error);

        res.status(201).json(result);
    } catch (error) {
        console.error('Error processing need:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get all needs (prioritized)
router.get('/', (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const needs = getPrioritizedNeeds(limit);
        res.json(needs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get needs as GeoJSON for map
router.get('/geo', (req, res) => {
    try {
        const needs = db.prepare(`
      SELECT * FROM needs 
      WHERE latitude IS NOT NULL AND longitude IS NOT NULL
      AND status NOT IN ('cancelled')
    `).all();

        const geojson = {
            type: 'FeatureCollection',
            features: needs.map(n => ({
                type: 'Feature',
                geometry: {
                    type: 'Point',
                    coordinates: [n.longitude, n.latitude]
                },
                properties: {
                    id: n.id,
                    type: n.type,
                    urgency: n.priority_score || n.urgency,
                    text: n.translated_text || n.original_text,
                    location_name: n.location_name,
                    status: n.status,
                    created_at: n.created_at
                }
            }))
        };

        res.json(geojson);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get heatmap data
router.get('/heatmap', (req, res) => {
    try {
        const needs = db.prepare(`
      SELECT latitude, longitude, priority_score, urgency 
      FROM needs 
      WHERE latitude IS NOT NULL AND longitude IS NOT NULL
      AND status NOT IN ('cancelled', 'resolved')
    `).all();

        const heatmapData = needs.map(n => [
            n.latitude,
            n.longitude,
            (n.priority_score || n.urgency) / 10
        ]);

        res.json(heatmapData);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Trigger prioritization manually
router.post('/prioritize', async (req, res) => {
    try {
        const result = await prioritizeAllNeeds();
        res.json({ success: true, prioritized: result.length });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update need status
router.patch('/:id', (req, res) => {
    try {
        const { status } = req.body;
        db.prepare('UPDATE needs SET status = ? WHERE id = ?').run(status, req.params.id);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
