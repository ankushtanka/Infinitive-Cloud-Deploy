/// <reference types="vite/client" />

interface Window {
  __APP_CONFIG__?: Record<string, string | undefined>;
  Razorpay?: new (options: Record<string, unknown>) => {
    open: () => void;
    on: (event: string, handler: (response: unknown) => void) => void;
  };
  Tawk_API?: {
    maximize?: () => void;
    minimize?: () => void;
    showWidget?: () => void;
    hideWidget?: () => void;
    onLoad?: () => void;
  };
}
