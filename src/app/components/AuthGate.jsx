"use client";
import { usePathname } from "next/navigation";
import LoginPage from "@/app/login/page";

export default function AuthGate({ children }) {
  const pathname = usePathname();
  if (pathname === "/employee-login") {
    return children;
  }
  return <LoginPage />;
}
