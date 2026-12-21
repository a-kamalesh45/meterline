import { supabase } from "../config/supabase.js";
import { logReportFailure } from "../services/report.service.js";

async function testConnection() {
    const { error } = await supabase
        .from("reports")
        .select("id, public_id, request_id, workloads, preferences, results, assumptions, created_at, current_monthly_cost, optimized_monthly_cost, annual_savings")
        .limit(0);

    if (error) {
        logReportFailure("retrieve", error);
        process.exitCode = 1;
        return;
    }

    console.log("Supabase reports columns are readable. Insert access was not tested.");
}

testConnection();
