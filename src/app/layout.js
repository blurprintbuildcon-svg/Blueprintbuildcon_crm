import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "./components/Sidebar";
import { cookies } from "next/headers";
import LoginPage from "./login/page";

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
  const cookieStore = await cookies(); 
  const isLoggedIn = (cookieStore.get("admin-auth")?.value) === "true";
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        {isLoggedIn && <Sidebar />}
        {isLoggedIn ? <main className="ml-36 overflow-x-auto">{children}</main> : <LoginPage />}
      </body>
    </html>
  );
}
