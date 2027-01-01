// `npm run eval` scores the saved answers. Add `-- --live` to ask the LLM again first, which needs the API keys.
import { runnerImport } from "vite";

const { module } = await runnerImport("./evals/score.ts", { configFile: false, logLevel: "error" });
await module.run(process.argv.includes("--live"));
