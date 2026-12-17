interface InvokeErrorMessageOptions {
  preferMessage?: boolean;
  fallback?: string;
}

/** Preserve the server's refusal without consuming the original response. */
export async function invokeErrorMessage(error: unknown, options: InvokeErrorMessageOptions = {}): Promise<string> {
  const original = error instanceof Error ? error.message : 'Falha ao chamar o serviço';
  const fallback = options.fallback || original;
  const context = (error as { context?: unknown } | null)?.context;
  if (!(context instanceof Response)) return fallback;
  try {
    const payload: unknown = await context.clone().json();
    if (payload && typeof payload === 'object') {
      const body = payload as { error?: unknown; message?: unknown };
      const candidates = options.preferMessage ? [body.message, body.error] : [body.error, body.message];
      for (const candidate of candidates) {
        if (typeof candidate === 'string' && candidate.trim()) return candidate;
      }
    }
  } catch {
    // Non-JSON gateway errors must not expose an HTML page in the Inbox.
  }
  return fallback;
}