const env = import.meta.env;

export const CLERK_KEY = env.VITE_CLERK_PUBLISHABLE_KEY || env.REACT_APP_CLERK_PUBLISHABLE_KEY || "";
export const API_BASE = `${(env.VITE_BACKEND_URL || env.REACT_APP_BACKEND_URL || "").replace(/\/$/, "")}/api`;
// Without a Clerk key the app runs as a local demo operator. The backend only
// accepts that identity outside production, so this cannot open a real deploy.
export const DEMO_MODE = !CLERK_KEY;
export const DEMO_TOKEN = "mock_test_token";
