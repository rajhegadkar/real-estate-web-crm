import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getAdminById } from "@/lib/repositories/authRepo";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const user = getAdminById(session.userId);
  if (!user) {
    return NextResponse.json({ error: "Session user not found" }, { status: 401 });
  }
  return NextResponse.json({ user });
}
