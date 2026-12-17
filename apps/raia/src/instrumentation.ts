export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureRuntimeEnvLoaded } = await import("./lib/runtime-env");
    ensureRuntimeEnvLoaded();
  }
}
