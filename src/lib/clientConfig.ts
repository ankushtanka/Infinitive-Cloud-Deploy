/** Read public settings injected at container startup, with Vite build values as fallback. */
export function getClientConfig(name: string): string | undefined {
  const runtimeConfig = typeof window !== "undefined" ? window.__APP_CONFIG__ : undefined;
  if (runtimeConfig && Object.prototype.hasOwnProperty.call(runtimeConfig, name)) {
    return runtimeConfig[name];
  }

  return import.meta.env[name] as string | undefined;
}
