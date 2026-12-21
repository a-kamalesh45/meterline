import { OpenAI } from "openai";
import { env } from "./env.js";

export const openai = new OpenAI({
    apiKey: env.OPENAI_API_KEY,
    baseURL: "https://api.openai.com/v1",
    timeout: 15000,
    maxRetries: 0
});
