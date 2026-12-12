/**
 * Admin path obfuscation utility for Infinitive Cloud.
 * The base admin path can be configured via VITE_ADMIN_PATH environment variable.
 */
export const ADMIN_PATH_PREFIX = (
  getClientConfig("VITE_ADMIN_PATH") || "infinitive-control-panel-7f9a"
).replace(/^\/+|\/+$/g, "");

/**
 * Returns a fully formatted secret admin path for routing and navigation.
 * Example: getAdminPath("dashboard") -> "/infinitive-control-panel-7f9a/dashboard"
 * Example: getAdminPath("login") -> "/infinitive-control-panel-7f9a/login"
 * Example: getAdminPath() -> "/infinitive-control-panel-7f9a"
 */
export const getAdminPath = (subpath = ""): string => {
  const cleanSub = subpath.replace(/^\/+/, "");
  return cleanSub ? `/${ADMIN_PATH_PREFIX}/${cleanSub}` : `/${ADMIN_PATH_PREFIX}`;
};
import { getClientConfig } from "@/lib/clientConfig";

