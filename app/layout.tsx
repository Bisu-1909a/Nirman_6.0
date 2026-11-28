import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GoldenHour | Hospital Emergency Dashboard",
  description: "Tell the emergency room what is coming — before the patient arrives.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
        {children}
      </body>
    </html>
  );
}
