import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
export async function POST(request) {
    try {
        const { email, password } = await request.json();

        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPassword = process.env.ADMIN_PASSWORD;
        const adminPasswordHash =
            process.env.ADMIN_PASSWORD_HASH ||
            "$2b$10$iVFY2OTP6fntxaY80TbunOBQ7GSmL4AxhkLbaxPQXjeQmkJ1FF1.e";
        // process.env.ADMIN_PASSWORD ||
        // process.env.ADMIN_PASSWORD_HASH ||
        // console.log("email:", adminEmail);
        // console.log("password hash:", adminPasswordHash);

        if (email !== adminEmail) {
            return NextResponse.json(
                { success: false, error: "Invalid email." },
                { status: 401 }
            );
        }

        const isValidPassword =
            (adminPassword && password === adminPassword) ||
            (await bcrypt.compare(password, adminPasswordHash));

        if (!isValidPassword) {
            return NextResponse.json(
                { success: false, error: "Invalid password." },
                { status: 401 }
            );
        }



        const response = NextResponse.json(
            { success: true, message: "Login successfully!" },
            { status: 200 }
        );
        response.cookies.set("admin-auth", "true", {
            httpOnly: true,
            secure: true,
            sameSite: "strict",
            path: "/",
            maxAge: 60 * 60 * 24, // 1 day
        });
        return response;
    } catch (error) {
        console.error("Login error:", error);
        return NextResponse.json(
            { success: false, error: "Internal server error" },
            { status: 500 }
        );
    }
}


// import {NextResponse } from "next/server";

// export default async function POST(request) {
//     try {
//         const reqBody = await request.json();
//         const { email, password } = reqBody;
//         const adminEmail = "email@gmail.com";
//         const adminPassword = "123456"
//         if (email !== adminEmail) {
//             return NextResponse.json({ success: false, error: "email is Wrong" });
//         }
//         if (password !== adminPassword) {
//             return NextResponse.json({ success: false, error: "Password is Wrong" });
//         }
//         console.log(email)
//         console.log(password);
//         const response = NextResponse.json({ success: true, message: "Login Successfully!" });
//         return response;
//     } catch (error) {
//         console.log("error...", error);
//         return NextResponse.json({ success: false, error });
//     }
// }