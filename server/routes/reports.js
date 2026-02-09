import express from 'express';
import { generateReport, getReports, getAgentLogs } from '../agents/reporting.js';

const router = express.Router();

// Get all reports
router.get('/', (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const reports = getReports(limit);
        // Parse JSON fields
        const parsed = reports.map(r => ({
            ...r,
            stats: JSON.parse(r.stats || '{}'),
            heatmap_data: JSON.parse(r.heatmap_data || '[]')
        }));
        res.json(parsed);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Generate new report
router.post('/generate', async (req, res) => {
    try {
        const report = await generateReport();
        res.json(report);
    } catch (error) {
        console.error('Report generation error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get agent activity logs
router.get('/logs', (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const logs = getAgentLogs(limit);
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
