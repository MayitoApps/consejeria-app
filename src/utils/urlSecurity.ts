/**
 * Valida que una URL externa utilice exclusivamente el protocolo HTTPS.
 */
export const isSafeHttpsUrl = (url?: string): boolean => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
};
