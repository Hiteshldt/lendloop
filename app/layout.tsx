import type { Metadata, Viewport } from "next";
import { Newsreader } from "next/font/google";
import localFont from "next/font/local";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { ConvexClientProvider } from "@/components/providers/convex-client-provider";
import "./globals.css";

/** Headings: a light, contemporary serif. */
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  axes: ["opsz"],
});

/** Body text: Open Sauce Sans (SIL Open Font License), self-hosted from @fontsource. */
const openSauce = localFont({
  variable: "--font-open-sauce",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
  // Turbopack can't read these woff2 files' metrics to size a fallback; the stack above is close enough.
  adjustFontFallback: false,
  src: [
    { path: "../node_modules/@fontsource/open-sauce-sans/files/open-sauce-sans-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/open-sauce-sans/files/open-sauce-sans-latin-500-normal.woff2", weight: "500" },
    { path: "../node_modules/@fontsource/open-sauce-sans/files/open-sauce-sans-latin-600-normal.woff2", weight: "600" },
    { path: "../node_modules/@fontsource/open-sauce-sans/files/open-sauce-sans-latin-700-normal.woff2", weight: "700" },
  ],
});

export const metadata: Metadata = {
  title: {
    default: "LendLoop · Borrow what you need. Lend what you don't.",
    template: "%s · LendLoop",
  },
  description:
    "LendLoop is a neighborhood tool library. Find a drill, a ladder or a tent nearby, and lend the things you rarely use.",
};

export const viewport: Viewport = {
  themeColor: "#171738",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${newsreader.variable} ${openSauce.variable}`}>
      <body className="min-h-dvh">
        <ClerkProvider
          localization={{
            signIn: { start: { title: "Sign in to LendLoop", subtitle: "Use the account you borrow and lend with." } },
            signUp: { start: { title: "Create your LendLoop account", subtitle: "Free for neighbors. Takes a minute." } },
          }}
          appearance={{
            variables: {
              colorPrimary: "#3423a6",
              colorForeground: "#171738",
              colorMutedForeground: "#4a4c6b",
              colorDanger: "#a11d2b",
              colorSuccess: "#17603a",
              colorRing: "#3423a6",
              colorModalBackdrop: "rgb(23 23 56 / 0.55)",
              fontFamily: "var(--font-open-sauce), system-ui, sans-serif",
              borderRadius: "0px",
            },
            elements: {
              cardBox: { borderRadius: 0, boxShadow: "0 1px 2px rgb(23 23 56 / 0.06), 0 12px 32px -12px rgb(23 23 56 / 0.25)" },
              headerTitle: { fontFamily: "var(--font-newsreader), Georgia, serif", fontWeight: 400, fontSize: "1.6rem", letterSpacing: "-0.015em" },
              formButtonPrimary: { fontWeight: 600 },
            },
          }}
        >
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </ClerkProvider>
        <Toaster
          position="top-center"
          richColors
          closeButton
          toastOptions={{ duration: 5000, style: { borderRadius: 0, fontFamily: "var(--font-open-sauce)" } }}
        />
      </body>
    </html>
  );
}
