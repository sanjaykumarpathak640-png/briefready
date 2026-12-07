import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady · Turn vague client requests into honest briefs",
  description:
    "Paste a client request and get a draft brief that separates Confirmed, Unclear and Missing details, with verified quotes and copy-ready client questions. No quote, no claim.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
