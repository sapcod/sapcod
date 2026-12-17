export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NODE_ENV === 'production') {
    const { ensureRaiaServerStarted } = await import('@/lib/raia-supervisor');
    await ensureRaiaServerStarted();
  }
}
