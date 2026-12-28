// Prints which keys are missing, never their values.
const required = [
  "SERPER_API_KEY",
  "GROQ_API_KEY",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
];
const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  console.error(`Missing in .env.local:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}
console.log("All environment variables are set.");
