// Vercel entrypoint: serve the Express app from the precompiled output in dist/
// (built by `npm run build`) so Vercel does not recompile src/ with its own TS settings.
import app from "../dist/app.js";

export default app;
