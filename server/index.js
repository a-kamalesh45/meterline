// Vercel entrypoint. Vercel's Express preset picks root index.js ahead of src/app.ts,
// so it runs the app tsc compiled into dist/ (via `npm run build`) instead of
// recompiling src/ with its own TypeScript settings.
import app from "./dist/app.js";

export default app;
