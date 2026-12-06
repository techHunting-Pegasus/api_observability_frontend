/**
 * Masks secrets before anything reaches the console or an export file,
 * so a log can be shared with another team without leaking tokens.
 */

export const MASK = "••••";

/** Query params that usually carry a token or a CDN signature. */
const SENSITIVE_PARAM = /^(token|access_token|auth|authorization|sig|signature|key|api_key|apikey|policy|key-pair-id|hdnts|hdnea|jwt|session|secret|password|x-amz-signature|x-amz-credential|x-amz-security-token)$/i;

/** Header or field names that carry credentials. */
const SENSITIVE_NAME = /(authorization|cookie|token|secret|password|api[-_]?key|x-[a-z-]*-key|session|jwt|credential)/i;

/** Long strings (e.g. an HTML error page in a response) are cut so one entry can't flood the console. */
const MAX_STRING = 500;

const URL_IN_TEXT = /https?:\/\/[^\s"'<>]+/g;

export function isSensitiveName(name: string): boolean {
  return SENSITIVE_NAME.test(name);
}

/** Returns the URL with sensitive query values masked. Unparseable input is returned unchanged. */
export function redactUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  let changed = false;
  parsed.searchParams.forEach((_value, name) => {
    if (SENSITIVE_PARAM.test(name)) {
      parsed.searchParams.set(name, MASK);
      changed = true;
    }
  });
  if (parsed.username || parsed.password) {
    parsed.username = "";
    parsed.password = "";
    changed = true;
  }
  // URL.toString() percent-encodes the mask; decode only the mask back so it stays readable.
  return changed ? parsed.toString().split(encodeURIComponent(MASK)).join(MASK) : url;
}

/** Masks every URL found inside free text (error messages often include the failing URL). */
export function redactText(text: string): string {
  return text.replace(URL_IN_TEXT, (url) => redactUrl(url));
}

export function redactHeaders(headers: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    result[name] = isSensitiveName(name) ? MASK : value;
  }
  return result;
}

/** Deep-redacts log data: sensitive keys are masked, URLs inside strings are cleaned. */
export function redactData(value: unknown, depth = 0): unknown {
  if (depth > 6) return "[too deep]";
  if (typeof value === "string") return redactText(value.length > MAX_STRING ? `${value.slice(0, MAX_STRING)}… (${value.length} chars)` : value);
  if (Array.isArray(value)) return value.map((item) => redactData(item, depth + 1));
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      result[key] = isSensitiveName(key) ? MASK : redactData(inner, depth + 1);
    }
    return result;
  }
  return value;
}
