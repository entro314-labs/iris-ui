import type { Metadata } from "next";
import { InlineScript } from "@/site/inline-script";
import { themeScript } from "@/site/theme";
import { baseUrl } from "@/site/urls";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: { default: "Iris UI — interface kit for AI products", template: "%s · Iris UI" },
  description:
    "React components and page blocks for AI-native products on one token set, in light and dark. Install them with the shadcn CLI.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body>{children}</body>
    </html>
  );
}
