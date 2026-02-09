import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables
dotenv.config();

// Import routes
import needsRouter from './routes/needs.js';
import volunteersRouter from './routes/volunteers.js';
import reportsRouter from './routes/reports.js';

// Import DB and seeder
import './db.js';
import { seedDatabase } from './data/seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' })); // For base64 images

// API Routes
app.use('/api/needs', needsRouter);
app.use('/api/volunteers', volunteersRouter);
app.use('/api/reports', reportsRouter);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        gemini: process.env.GEMINI_API_KEY ? 'configured' : 'missing'
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, async () => {
    await seedDatabase();

    console.log(`
╔═══════════════════════════════════════════════════════════╗
║                    🇲🇦 TAAWUN MAROC 🇲🇦                     ║
║         Multi-Agent Humanitarian Coordination             ║
╠═══════════════════════════════════════════════════════════╣
║  Server running on: http://localhost:${PORT}                 ║
║  Gemini API: ${process.env.GEMINI_API_KEY ? '✅ Configured' : '❌ Missing'}                            ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

export default app;
