export type ActionResult = { success: true; message: string } | { success: false; message: string };

export function unexpectedFailure(error: unknown, action: string): ActionResult {
  if (process.env.NODE_ENV === 'development') {
    console.error(`[admin:${action}]`, error);
  }
  return { success: false, message: `Terjadi kendala saat ${action}. Silakan coba lagi.` };
}
