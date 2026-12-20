import { openai } from "../config/openai.js";
import { env } from "../config/env.js";

async function testConnection() {
    try {
        const model = await openai.models.retrieve(
            env.OPENAI_MODEL
        );

        console.log("OpenAI model accessible:", model.id);
    } catch (error) {
        console.error("OpenAI connection failed:", error);
        process.exitCode = 1;
    }
}

testConnection();