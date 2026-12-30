/** On your own computer, this goes on with the work that was open when the server stopped. On Vercel, it does nothing. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { getWorld } = await import('workflow/runtime');
  const world = await getWorld();
  await world.start?.();
}
