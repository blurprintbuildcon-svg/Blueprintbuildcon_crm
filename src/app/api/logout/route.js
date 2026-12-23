
import { NextResponse } from "next/server";

export async function POST() {
    const response = NextResponse.json({ success: true, message: "Logged out" });
    response.cookies.set("admin-auth", "", {
        httpOnly: true,
        path: "/",
        expires: new Date(0), // Expire immediately
    });
    return response;
}
// import { NextResponse } from "next/server";

// export async function POST() {
//     const res = NextResponse.json({ success: true, message: "Logged out" });
//     res.cookies.set("admin-auth", "", { maxAge: 0, path: "/" });
//     return res;
// }