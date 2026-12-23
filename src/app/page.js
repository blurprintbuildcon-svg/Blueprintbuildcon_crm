import { cookies } from "next/headers";
import LoginPage from "./login/page";
import Dashboard from "./components/Dashboard";

export default async function Home() {
    const cookieStore = await cookies(); // ✅ now returns a Promise
    const isLoggedIn = (cookieStore.get("admin-auth")?.value) === "true";
    return (
        <section className="bg-[#0d0d0d] min-h-screen">
            {isLoggedIn ? <Dashboard /> : <LoginPage />}
        </section>
    );
}
