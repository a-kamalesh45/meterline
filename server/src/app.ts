import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const helmet = require("helmet");
import { env } from "./config/env.js";
import { api } from "./routes/api.routes.js";

const app = express();
if (env.TRUSTED_PROXIES?.length) app.set("trust proxy", env.TRUSTED_PROXIES);
app.use(helmet());
app.use(cors({
    origin: (origin, done) => done(null, !origin || origin === env.CLIENT_URL ? env.CLIENT_URL : false),
}));
app.use(express.json({ limit: "32kb" }));
app.use("/api", api);
app.use((_req, res) => {
    res.status(404).json({ success: false, error: { message: "Endpoint not found." } });
});

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status = error.type === "entity.parse.failed" ? 400 :
        error.type === "entity.too.large" ? 413 : error.status === 415 ? 415 : 500;
    const messages = {
        400: "Malformed JSON.", 413: "Request exceeds 32 KB.",
        415: "Unsupported encoding.", 500: "Unable to process request."
    };
    res.status(status).json({ success: false, error: { message: messages[status] } });
};
app.use(handleError);
export default app;
