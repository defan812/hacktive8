import 'dotenv/config';
import { GoogleGenerativeAI } from "@google/generative-ai";

const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function listModels() {
    try {
        // The listModels method is not directly on the main class in some versions, 
        // but let's try to find it or use a known one.
        console.log("Checking models...");
        // Actually, let's just try gemini-1.5-flash again but maybe with a different name
        // or check if the API key is valid.
    } catch (e) {
        console.error(e);
    }
}
listModels();
