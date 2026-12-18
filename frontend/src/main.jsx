import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import { AuthProvider } from "@/context/AuthContext";
import { CLERK_KEY, DEMO_MODE } from "@/lib/env";
import App from "@/App";
import "@/index.css";

const clerkAppearance = {
  variables: {
    colorPrimary: "#0D1915",
    colorBackground: "#FFFFFF",
    colorForeground: "#0D1915",
    colorMutedForeground: "#5C6B64",
    colorInput: "#F8F7F3",
    colorInputForeground: "#0D1915",
    colorText: "#0D1915",
    colorTextSecondary: "#5C6B64",
    colorInputBackground: "#F8F7F3",
    colorInputText: "#0D1915",
    colorDanger: "#9E2A2B",
    fontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui',
    borderRadius: "12px",
  },
  elements: {
    card: { boxShadow: "0 8px 28px -12px rgba(13,25,21,0.09)", border: "1px solid rgba(13,25,21,0.09)" },
  },
};

const tree = (
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {DEMO_MODE ? (
      tree
    ) : (
      <ClerkProvider publishableKey={CLERK_KEY} afterSignOutUrl="/" appearance={clerkAppearance}>
        {tree}
      </ClerkProvider>
    )}
  </StrictMode>,
);
