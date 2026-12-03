import type { Metadata, Viewport } from "next";
import { Fraunces, Public_Sans } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { ConvexClientProvider } from "@/components/providers/convex-client-provider";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "LendLoop · Borrow what you need. Lend what you don't.",
    template: "%s · LendLoop",
  },
  description:
    "LendLoop is a neighbourhood tool library. Find a drill, a ladder or a tent nearby, and lend the things you rarely use.",
};

export const viewport: Viewport = {
  themeColor: "#f6f4ee",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${publicSans.variable}`}>
      <body className="min-h-dvh">
        <ClerkProvider
          appearance={{
            variables: {
              colorPrimary: "#1e4d36",
              fontFamily: "var(--font-public-sans)",
              borderRadius: "0.6rem",
            },
          }}
        >
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </ClerkProvider>
        <Toaster position="top-center" richColors closeButton toastOptions={{ duration: 5000 }} />
      </body>
    </html>
  );
}
