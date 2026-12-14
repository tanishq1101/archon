import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import { AuthProvider } from "@/context/AuthContext";
import { CLERK_KEY, DEMO_MODE } from "@/lib/env";
import App from "@/App";
import "@/index.css";

const clerkAppearance = {
  variables: {
    colorPrimary: "#151513",
    colorBackground: "#F7F5F0",
    colorForeground: "#151513",
    colorMutedForeground: "#6A685F",
    colorInput: "#F7F5F0",
    colorInputForeground: "#151513",
    colorText: "#151513",
    colorTextSecondary: "#6A685F",
    colorInputBackground: "#F7F5F0",
    colorInputText: "#151513",
    colorDanger: "#B3261E",
    fontFamily: '"Archivo Variable", ui-sans-serif, system-ui',
    borderRadius: "3px",
  },
  elements: {
    card: { boxShadow: "none", border: "1px solid rgba(21,21,19,0.13)" },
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
