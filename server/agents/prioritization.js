import { generateJSON, reasonWithContext } from '../gemini.js';
import db from '../db.js';

const PRIORITIZATION_PROMPT = `
You are an emergency response AI prioritizing humanitarian needs in post-disaster Morocco.

PRIORITIZATION CRITERIA (in order of importance):
1. Life-threatening situations (trapped, injured, medical emergencies): 9-10
2. Vulnerable populations (children, elderly, disabled, pregnant): 8-9
3. Basic survival needs (water, food for multiple days missing): 7-8
4. Shelter needs in extreme weather: 6-7
5. Medical supplies for chronic conditions: 5-6
6. General supplies and non-urgent needs: 3-5
7. Already partially addressed needs: 1-3

MOROCCO CONTEXT:
- Earthquake zones: Al Haouz, High Atlas, Taroudant are priority
- Flood-prone: Ouarzazate valleys, coastal areas
- Remote douars have limited access
- Consider: road accessibility, helicopter zones, nearby hospitals

CURRENT NEEDS IN SYSTEM:
{allNeeds}

For EACH need, provide a priority score and brief reasoning.

Return JSON array:
[
  {
    "id": "need_id",
    "priority_score": 0.0-10.0,
    "reasoning": "brief explanation",
    "recommended_action": "immediate/urgent/standard/monitor"
  }
]
`;

export async function prioritizeAllNeeds() {
    // Get all unresolved needs
    const needs = db.prepare(`
    SELECT id, original_text, translated_text, type, location_name, 
           latitude, longitude, urgency, quantity, created_at
    FROM needs 
    WHERE status NOT IN ('resolved', 'cancelled')
    ORDER BY created_at DESC
    LIMIT 50
  `).all();

    if (needs.length === 0) {
        return [];
    }

    const prompt = PRIORITIZATION_PROMPT.replace(
        '{allNeeds}',
        JSON.stringify(needs.map(n => ({
            id: n.id,
            text: n.translated_text || n.original_text,
            type: n.type,
            location: n.location_name,
            initial_urgency: n.urgency,
            created: n.created_at
        })), null, 2)
    );

    let priorities;
    try {
        priorities = await generateJSON(prompt);
    } catch (error) {
        console.error('Prioritization error:', error);
        // Fallback to initial urgency
        priorities = needs.map(n => ({
            id: n.id,
            priority_score: n.urgency,
            reasoning: 'Fallback to initial urgency',
            recommended_action: n.urgency >= 7 ? 'urgent' : 'standard'
        }));
    }

    // Update database with priorities
    const updateStmt = db.prepare(`
    UPDATE needs 
    SET priority_score = ?, priority_reasoning = ?
    WHERE id = ?
  `);

    for (const p of priorities) {
        updateStmt.run(p.priority_score, p.reasoning, p.id);
    }

    // Log agent activity
    db.prepare(`
    INSERT INTO agent_logs (agent_name, action, input_summary, output_summary)
    VALUES (?, ?, ?, ?)
  `).run(
        'Prioritization',
        'prioritize_batch',
        `Processed ${needs.length} needs`,
        `Top priority: ${priorities[0]?.id || 'none'}`
    );

    return priorities;
}

export function getPrioritizedNeeds(limit = 50) {
    return db.prepare(`
    SELECT * FROM needs 
    WHERE status NOT IN ('resolved', 'cancelled')
    ORDER BY priority_score DESC, urgency DESC, created_at ASC
    LIMIT ?
  `).all(limit);
}
