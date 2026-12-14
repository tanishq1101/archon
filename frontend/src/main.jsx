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
    colorPrimary: "#FF6A3D",
    colorBackground: "#0D1017",
    colorForeground: "#ECEDEF",
    colorMutedForeground: "#7E8494",
    colorInput: "#05060A",
    colorInputForeground: "#ECEDEF",
    colorText: "#ECEDEF",
    colorTextSecondary: "#7E8494",
    colorInputBackground: "#05060A",
    colorInputText: "#ECEDEF",
    fontFamily: "Geist, ui-sans-serif, system-ui",
    borderRadius: "0.75rem",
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
