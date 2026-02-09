import { generateJSON } from '../gemini.js';
import db from '../db.js';
import { v4 as uuidv4 } from 'uuid';

const MATCHING_PROMPT = `
You are a volunteer coordinator AI for disaster relief in Morocco.

MATCHING CRITERIA:
1. Distance: Closer volunteers preferred (calculate from lat/lng)
2. Skills match: 
   - Medical needs → doctors, nurses, paramedics
   - Rescue → search_rescue, firefighters, military
   - Food/Water → logistics, drivers, general
   - Shelter → construction, engineers, general
3. Availability: Only match available volunteers
4. Load balancing: Don't overload any single volunteer

NEEDS TO MATCH:
{needs}

AVAILABLE VOLUNTEERS:
{volunteers}

For each need, suggest the best volunteer match.

Return JSON array:
[
  {
    "need_id": "string",
    "volunteer_id": "string",
    "match_score": 0.0-1.0,
    "reasoning": "why this match",
    "estimated_distance_km": number
  }
]
`;

// Haversine formula for distance calculation
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export async function matchVolunteers() {
    // Get high-priority unmatched needs
    const needs = db.prepare(`
    SELECT n.* FROM needs n
    LEFT JOIN matches m ON n.id = m.need_id AND m.status = 'accepted'
    WHERE n.status NOT IN ('resolved', 'cancelled')
    AND m.id IS NULL
    ORDER BY n.priority_score DESC
    LIMIT 20
  `).all();

    // Get available volunteers
    const volunteers = db.prepare(`
    SELECT * FROM volunteers 
    WHERE availability = 'available'
  `).all();

    if (needs.length === 0 || volunteers.length === 0) {
        return [];
    }

    const prompt = MATCHING_PROMPT
        .replace('{needs}', JSON.stringify(needs.map(n => ({
            id: n.id,
            type: n.type,
            location: n.location_name,
            lat: n.latitude,
            lng: n.longitude,
            urgency: n.priority_score || n.urgency,
            text: n.translated_text || n.original_text
        })), null, 2))
        .replace('{volunteers}', JSON.stringify(volunteers.map(v => ({
            id: v.id,
            name: v.name,
            skills: JSON.parse(v.skills || '[]'),
            lat: v.latitude,
            lng: v.longitude,
            location: v.location_name
        })), null, 2));

    let matches;
    try {
        matches = await generateJSON(prompt);
    } catch (error) {
        console.error('Matching error:', error);
        // Simple fallback: match by distance
        matches = needs.slice(0, volunteers.length).map((need, i) => ({
            need_id: need.id,
            volunteer_id: volunteers[i].id,
            match_score: 0.5,
            reasoning: 'Distance-based fallback match',
            estimated_distance_km: need.latitude && volunteers[i].latitude
                ? calculateDistance(need.latitude, need.longitude, volunteers[i].latitude, volunteers[i].longitude)
                : 0
        }));
    }

    // Save matches to database
    const insertStmt = db.prepare(`
    INSERT INTO matches (id, need_id, volunteer_id, score, reasoning, status)
    VALUES (?, ?, ?, ?, ?, 'suggested')
  `);

    for (const match of matches) {
        insertStmt.run(
            uuidv4(),
            match.need_id,
            match.volunteer_id,
            match.match_score,
            match.reasoning
        );
    }

    // Log agent activity
    db.prepare(`
    INSERT INTO agent_logs (agent_name, action, input_summary, output_summary)
    VALUES (?, ?, ?, ?)
  `).run(
        'Matching',
        'match_volunteers',
        `${needs.length} needs, ${volunteers.length} volunteers`,
        `Created ${matches.length} matches`
    );

    return matches;
}

export function getMatches(status = null) {
    if (status) {
        return db.prepare(`
      SELECT m.*, n.original_text as need_text, n.type as need_type,
             v.name as volunteer_name, v.skills as volunteer_skills
      FROM matches m
      JOIN needs n ON m.need_id = n.id
      JOIN volunteers v ON m.volunteer_id = v.id
      WHERE m.status = ?
      ORDER BY m.created_at DESC
    `).all(status);
    }
    return db.prepare(`
    SELECT m.*, n.original_text as need_text, n.type as need_type,
           v.name as volunteer_name, v.skills as volunteer_skills
    FROM matches m
    JOIN needs n ON m.need_id = n.id
    JOIN volunteers v ON m.volunteer_id = v.id
    ORDER BY m.created_at DESC
  `).all();
}

export function updateMatchStatus(matchId, status) {
    return db.prepare('UPDATE matches SET status = ? WHERE id = ?').run(status, matchId);
}
