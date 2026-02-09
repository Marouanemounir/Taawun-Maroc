import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Main model for text generation
export const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        topK: 40,
        maxOutputTokens: 8192,
    }
});

// Helper function for structured JSON responses
export async function generateJSON(prompt, schema = null) {
    const jsonModel = genAI.getGenerativeModel({
        model: 'gemini-2.0-flash',
        generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
        }
    });

    const result = await jsonModel.generateContent(prompt);
    const text = result.response.text();
    return JSON.parse(text);
}

// Helper for multimodal (text + image)
export async function analyzeWithImage(prompt, imageBase64, mimeType = 'image/jpeg') {
    const result = await model.generateContent([
        prompt,
        {
            inlineData: {
                mimeType,
                data: imageBase64
            }
        }
    ]);
    return result.response.text();
}

// Helper for long context reasoning
export async function reasonWithContext(systemPrompt, contextData, query) {
    const fullPrompt = `${systemPrompt}

CONTEXT DATA:
${JSON.stringify(contextData, null, 2)}

QUERY:
${query}`;

    const result = await model.generateContent(fullPrompt);
    return result.response.text();
}

export default genAI;
