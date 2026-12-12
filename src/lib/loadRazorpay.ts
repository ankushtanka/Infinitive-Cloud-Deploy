const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

let loaderPromise: Promise<boolean> | null = null;

/**
 * Lazily loads the Razorpay checkout script. The script is only injected when
 * the user actually reaches the payment step, instead of render-blocking every
 * page load. Resolves to `true` once `window.Razorpay` is available.
 */
export function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  if (loaderPromise) return loaderPromise;

  loaderPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SRC}"]`
    );

    const handleLoad = () => resolve(Boolean(window.Razorpay));
    const handleError = () => {
      loaderPromise = null; // allow a retry on the next attempt
      resolve(false);
    };

    if (existing) {
      existing.addEventListener("load", handleLoad, { once: true });
      existing.addEventListener("error", handleError, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SRC;
    script.async = true;
    script.addEventListener("load", handleLoad, { once: true });
    script.addEventListener("error", handleError, { once: true });
    document.body.appendChild(script);
  });

  return loaderPromise;
}
