const buildConfig = {
  VITE_API_URL: import.meta.env.VITE_API_URL,
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  VITE_RAZORPAY_KEY_ID: import.meta.env.VITE_RAZORPAY_KEY_ID,
  VITE_TAWK_CHAT_URL: import.meta.env.VITE_TAWK_CHAT_URL,
  VITE_TAWK_EMBED_ID: import.meta.env.VITE_TAWK_EMBED_ID,
  VITE_TAWK_WIDGET_ID: import.meta.env.VITE_TAWK_WIDGET_ID,
  VITE_ADMIN_PATH: import.meta.env.VITE_ADMIN_PATH,
  VITE_MIDDLEWARE_URL: import.meta.env.VITE_MIDDLEWARE_URL,
};

/** Read public settings injected at container startup, with Vite build values as fallback. */
export function getClientConfig(name: string): string | undefined {
  const runtimeConfig = typeof window !== "undefined" ? window.__APP_CONFIG__ : undefined;
  if (runtimeConfig && Object.prototype.hasOwnProperty.call(runtimeConfig, name)) {
    return runtimeConfig[name];
  }

  if (Object.prototype.hasOwnProperty.call(buildConfig, name)) {
    return buildConfig[name as keyof typeof buildConfig];
  }

  return undefined;
}
