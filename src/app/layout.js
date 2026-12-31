import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "./components/Sidebar";
import AuthGate from "./components/AuthGate";
import { getActiveSession } from "./lib/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Blueprint Buildcon",
  description: "Blueprint Buildcon CRM & Lead Management System",
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default async function RootLayout({ children }) {
  const session = await getActiveSession();
  const isLoggedIn = Boolean(session);

  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        {isLoggedIn && <Sidebar user={session} />}
        {isLoggedIn ? (
          <main className="ml-36 overflow-x-auto">{children}</main>
        ) : (
          <AuthGate>{children}</AuthGate>
        )}
      </body>
    </html>
  );
}
