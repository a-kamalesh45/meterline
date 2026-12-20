import { supabase } from "../config/supabase.js";

async function testConnection() {
    const { error } = await supabase
        .from("reports")
        .select("id")
        .limit(1);

    if (error) {
        console.error("Supabase connection failed:", error.message);
        process.exitCode = 1;
        return;
    }

    console.log("Supabase connected successfully");
}

testConnection();