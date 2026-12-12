import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { affiliateApi } from "@/lib/affiliate-api";

export function useReferralTracking() {
  const location = useLocation();

  useEffect(() => {
    try {
      const searchParams = new URLSearchParams(location.search);
      const refCode = searchParams.get("ref") || searchParams.get("aff") || searchParams.get("referral");

      if (refCode) {
        const cleanCode = refCode.trim().toUpperCase();

        // Save in localStorage & cookie (60 days)
        localStorage.setItem("ic_ref", cleanCode);
        document.cookie = `ic_ref=${cleanCode}; max-age=${60 * 24 * 60 * 60}; path=/; SameSite=Lax`;

        // Record click if not already recorded in session
        const sessionTracked = sessionStorage.getItem(`tracked_ref_${cleanCode}`);
        if (!sessionTracked) {
          sessionStorage.setItem(`tracked_ref_${cleanCode}`, "true");
          affiliateApi.trackClick(cleanCode).catch(() => {
            /* ignore tracking error */
          });
        }
      }
    } catch {
      /* ignore storage error */
    }
  }, [location.search]);
}

export function getActiveReferralCode(): string | null {
  try {
    return localStorage.getItem("ic_ref") || null;
  } catch {
    return null;
  }
}
