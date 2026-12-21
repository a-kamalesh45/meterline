import { extract } from "../services/intake.service.js";

try {
    const result = await extract("Our support chatbot handles 2k requests per month.", AbortSignal.timeout(45000));
    if (result.workloads[0]?.requestsPerMonth.value !== 2000) throw new Error("Unexpected draft");
    console.log("Gemini extraction and monthly request normalization passed.");
} catch (error) {
    console.error("Gemini extraction failed", error instanceof Error ? error.name : "unknown");
    process.exitCode = 1;
}
