import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { FeedbackProvider } from "@/components/feedback";
import "./globals.css";

export const metadata: Metadata = {
  title: "MotorFlow · Dashboard",
  description: "Resumen operativo de MotorFlow, gestion de talleres mecanicos.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={GeistSans.variable}>
        <FeedbackProvider>{children}</FeedbackProvider>
      </body>
    </html>
  );
}
