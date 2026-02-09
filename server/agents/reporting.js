import { generateJSON, model } from '../gemini.js';
import db from '../db.js';
import { v4 as uuidv4 } from 'uuid';

const REPORT_PROMPT = `
You are generating an official humanitarian situation report for Moroccan authorities.

CURRENT SITUATION DATA:
{data}

Generate a professional bilingual report (French and Arabic) with:
1. Executive Summary
2. Key Statistics
3. Geographic Distribution
4. Priority Areas Requiring Immediate Attention
5. Resource Allocation Recommendations
6. Volunteer Deployment Status

The report should be suitable for:
- Ministry of Interior
- Royal Armed Forces humanitarian units
- International humanitarian organizations (UN, Red Crescent)

Return JSON:
{
  "title_fr": "French title",
  "title_ar": "Arabic title",
  "summary_fr": "French executive summary (2-3 paragraphs)",
  "summary_ar": "Arabic executive summary (2-3 paragraphs)",
  "statistics": {
    "total_needs": number,
    "critical_needs": number,
    "needs_by_type": {"food": n, "water": n, ...},
    "needs_by_location": {"Marrakech": n, ...},
    "volunteers_deployed": number,
    "matches_pending": number
  },
  "priority_zones": [
    {"location": "name", "urgency": "critical/high/medium", "reason": "brief"}
  ],
  "recommendations": ["action 1", "action 2", ...]
}
`;

export async function generateReport() {
    // Gather all data
    const needs = db.prepare(`
    SELECT * FROM needs 
    WHERE status NOT IN ('cancelled')
    ORDER BY priority_score DESC
  `).all();

    const volunteers = db.prepare('SELECT * FROM volunteers').all();
    const matches = db.prepare('SELECT * FROM matches').all();

    // Calculate statistics
    const stats = {
        total_needs: needs.length,
        critical_needs: needs.filter(n => n.priority_score >= 8).length,
        resolved_needs: needs.filter(n => n.status === 'resolved').length,
        pending_needs: needs.filter(n => n.status !== 'resolved').length,
        total_volunteers: volunteers.length,
        active_matches: matches.filter(m => m.status === 'accepted').length,
        needs_by_type: {},
        needs_by_location: {}
    };

    needs.forEach(n => {
        stats.needs_by_type[n.type] = (stats.needs_by_type[n.type] || 0) + 1;
        if (n.location_name && n.location_name !== 'unknown') {
            stats.needs_by_location[n.location_name] = (stats.needs_by_location[n.location_name] || 0) + 1;
        }
    });

    // Generate heatmap data
    const heatmapData = needs
        .filter(n => n.latitude && n.longitude)
        .map(n => ({
            lat: n.latitude,
            lng: n.longitude,
            intensity: n.priority_score || n.urgency
        }));

    const prompt = REPORT_PROMPT.replace('{data}', JSON.stringify({
        statistics: stats,
        top_priority_needs: needs.slice(0, 10).map(n => ({
            type: n.type,
            location: n.location_name,
            text: n.translated_text,
            priority: n.priority_score
        })),
        volunteer_coverage: volunteers.length > 0 ?
            `${volunteers.length} volunteers covering ${new Set(volunteers.map(v => v.location_name)).size} locations` :
            'No volunteers registered yet'
    }, null, 2));

    let report;
    try {
        report = await generateJSON(prompt);
    } catch (error) {
        console.error('Report generation error:', error);
        report = {
            title_fr: 'Rapport de Situation - Taawun Maroc',
            title_ar: 'تقرير الوضع - تعاون المغرب',
            summary_fr: `Situation actuelle: ${stats.total_needs} besoins signalés, ${stats.critical_needs} critiques.`,
            summary_ar: `الوضع الحالي: ${stats.total_needs} احتياج تم الإبلاغ عنه، ${stats.critical_needs} حرج.`,
            statistics: stats,
            priority_zones: [],
            recommendations: ['Continuer la collecte de données', 'Mobiliser plus de bénévoles']
        };
    }

    // Save report
    const reportId = uuidv4();
    db.prepare(`
    INSERT INTO reports (id, title, summary_fr, summary_ar, stats, heatmap_data)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
        reportId,
        report.title_fr,
        report.summary_fr,
        report.summary_ar,
        JSON.stringify(report.statistics),
        JSON.stringify(heatmapData)
    );

    // Log agent activity
    db.prepare(`
    INSERT INTO agent_logs (agent_name, action, input_summary, output_summary)
    VALUES (?, ?, ?, ?)
  `).run(
        'Reporting',
        'generate_report',
        `${stats.total_needs} needs, ${stats.total_volunteers} volunteers`,
        reportId
    );

    return {
        id: reportId,
        ...report,
        heatmap_data: heatmapData,
        generated_at: new Date().toISOString()
    };
}

export function getReports(limit = 10) {
    return db.prepare(`
    SELECT * FROM reports 
    ORDER BY created_at DESC 
    LIMIT ?
  `).all(limit);
}

export function getAgentLogs(limit = 50) {
    return db.prepare(`
    SELECT * FROM agent_logs 
    ORDER BY created_at DESC 
    LIMIT ?
  `).all(limit);
}
