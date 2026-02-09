import { generateJSON } from '../gemini.js';
import db from '../db.js';
import { v4 as uuidv4 } from 'uuid';

// Moroccan context for better extraction
const MOROCCO_CONTEXT = `
You are an AI assistant helping with humanitarian aid coordination in Morocco after earthquakes and floods.
Understand Moroccan Darija (dialect), Arabic, French, and Berber/Amazigh.

Common terms:
- "douar" = small village
- "taâwun" = mutual aid/solidarity
- "l'ma" / "الماء" = water
- "lmakla" / "الماكلة" = food
- "dwaya" / "الدوا" = medicine
- "dar" / "الدار" = house/shelter
- "jbed" = to need/require

Locations to recognize: Marrakech, Al Haouz, Taroudant, Chichaoua, Ouarzazate, Casablanca, Agadir
`;

const EXTRACTION_PROMPT = `${MOROCCO_CONTEXT}

Analyze this humanitarian need request and extract structured information.
The text may be in Darija, Arabic, French, or mixed.

INPUT TEXT: {text}
{imageContext}

Return a JSON object with:
{
  "translated_text": "English translation of the request",
  "type": "one of: food, water, medicine, shelter, rescue, volunteers, supplies, other",
  "location_name": "extracted location name or 'unknown'",
  "urgency": number 1-10 (10 = life-threatening emergency),
  "quantity": "extracted quantity or 'unspecified'",
  "entities": ["list of specific items mentioned"],
  "language_detected": "darija/arabic/french/berber/mixed"
}
`;

const DEDUP_PROMPT = `${MOROCCO_CONTEXT}

Compare these two humanitarian need requests and determine if they are duplicates or very similar.
Consider: same location, same type of need, similar timeframe, similar quantities.

REQUEST 1:
{request1}

REQUEST 2:
{request2}

Return JSON:
{
  "is_duplicate": true/false,
  "similarity_score": 0.0-1.0,
  "reasoning": "brief explanation"
}
`;

export async function processNeed(text, imageBase64 = null, latitude = null, longitude = null) {
    const needId = uuidv4();

    // Step 1: Extract entities using Gemini
    const imageContext = imageBase64
        ? "An image was also provided showing the situation."
        : "";

    const extractionPrompt = EXTRACTION_PROMPT
        .replace('{text}', text)
        .replace('{imageContext}', imageContext);

    let extracted;
    try {
        extracted = await generateJSON(extractionPrompt);
    } catch (error) {
        console.error('Gemini extraction error:', error);
        extracted = {
            translated_text: text,
            type: 'other',
            location_name: 'unknown',
            urgency: 5,
            quantity: 'unspecified',
            entities: [],
            language_detected: 'unknown'
        };
    }

    // Step 2: Check for duplicates
    const recentNeeds = db.prepare(`
    SELECT * FROM needs 
    WHERE created_at > datetime('now', '-24 hours')
    AND status != 'resolved'
    ORDER BY created_at DESC
    LIMIT 20
  `).all();

    let dedupeGroup = needId;

    for (const existingNeed of recentNeeds) {
        try {
            const dedupPrompt = DEDUP_PROMPT
                .replace('{request1}', JSON.stringify({
                    text: existingNeed.original_text,
                    type: existingNeed.type,
                    location: existingNeed.location_name
                }))
                .replace('{request2}', JSON.stringify({
                    text: text,
                    type: extracted.type,
                    location: extracted.location_name
                }));

            const dedupResult = await generateJSON(dedupPrompt);

            if (dedupResult.is_duplicate && dedupResult.similarity_score > 0.8) {
                dedupeGroup = existingNeed.dedupe_group || existingNeed.id;
                console.log(`Duplicate detected: ${needId} -> ${dedupeGroup}`);
                break;
            }
        } catch (error) {
            console.error('Dedup check error:', error);
        }
    }

    // Step 3: Save to database
    const stmt = db.prepare(`
    INSERT INTO needs (
      id, original_text, translated_text, type, location_name,
      latitude, longitude, urgency, quantity, image_url,
      status, dedupe_group, processed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `);

    stmt.run(
        needId,
        text,
        extracted.translated_text,
        extracted.type,
        extracted.location_name,
        latitude,
        longitude,
        extracted.urgency,
        extracted.quantity,
        imageBase64 ? `data:image/jpeg;base64,${imageBase64.substring(0, 50)}...` : null,
        'processed',
        dedupeGroup
    );

    // Log agent activity
    db.prepare(`
    INSERT INTO agent_logs (agent_name, action, input_summary, output_summary)
    VALUES (?, ?, ?, ?)
  `).run(
        'Ingestion',
        'process_need',
        text.substring(0, 100),
        JSON.stringify(extracted).substring(0, 200)
    );

    return {
        id: needId,
        ...extracted,
        latitude,
        longitude,
        dedupeGroup,
        status: 'processed'
    };
}

export function getRecentNeeds(limit = 50) {
    return db.prepare(`
    SELECT * FROM needs 
    ORDER BY created_at DESC 
    LIMIT ?
  `).all(limit);
}
