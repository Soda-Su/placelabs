import type { Metadata } from "next";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "Place Labs",
  description: "AI copilot that helps students decide, learn, and act step by step."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
