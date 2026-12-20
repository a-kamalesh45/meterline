import { Router } from "express";
import { analysis, models } from "../controllers/analysis.controller.js";

export const api = Router();

api.get("/health", (_req, res) => {
    res.json({ success: true, data: { status: "ok" }, message: "Server is running" });
});
api.get("/models", models);
api.post("/analysis", analysis);
