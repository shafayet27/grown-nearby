import type { NextRequest } from "next/server";
import { handleAuthLink } from "@/lib/auth/link";

// The link in the "reset your password" message
export async function GET(request: NextRequest) {
  return handleAuthLink(request, "recovery");
}
