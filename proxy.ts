import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig, ROLE_HOME } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const role = req.auth?.user?.role;

  if (!role) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    return NextResponse.redirect(loginUrl);
  }

  const requiredRole = pathname.startsWith("/owner")
    ? "OWNER"
    : pathname.startsWith("/manager")
      ? "MANAGER"
      : pathname.startsWith("/staff")
        ? "STAFF"
        : undefined;

  if (requiredRole && role !== requiredRole) {
    return NextResponse.redirect(new URL(ROLE_HOME[role], req.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/owner/:path*", "/manager/:path*", "/staff/:path*"],
};
