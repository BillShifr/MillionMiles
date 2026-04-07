import { NextResponse } from "next/server";

export const POST = async () => {
  const response = NextResponse.redirect(
    new URL("/login", process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000")
  );
  response.cookies.delete("token");
  return response;
};
