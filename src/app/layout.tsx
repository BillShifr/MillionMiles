import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MillionMiles — Car Marketplace",
  description: "Browse thousands of cars from Japanese market",
};

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
};

export default RootLayout;
