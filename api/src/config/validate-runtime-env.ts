export function validateRuntimeEnv(env: Record<string, unknown>) {
  const required = ["DATABASE_URL", "BETTER_AUTH_SECRET"];
  const present = (name: string) =>
    typeof env[name] === "string" && env[name].trim().length > 0;

  if (env.NODE_ENV === "production") {
    required.push("WEB_ORIGIN");
  }

  const missing = required.filter((name) => !present(name));
  if (env.NODE_ENV === "production" && !present("API_PUBLIC_URL") && !present("BETTER_AUTH_URL")) {
    missing.push("API_PUBLIC_URL or BETTER_AUTH_URL");
  }
  if (missing.length > 0) {
    throw new Error(`API cannot start. Missing required environment variables: ${missing.join(", ")}`);
  }

  return env;
}
