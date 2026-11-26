import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  // route handler não tem a checagem de origem das Server Actions: outro site não pode deslogar o usuário
  if (request.headers.get("sec-fetch-site") === "cross-site") return new NextResponse("forbidden", { status: 403 });
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login", request.nextUrl.origin), 303);
}
