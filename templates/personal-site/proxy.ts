import { NextRequest, NextResponse } from "next/server";

/** The personal site owns the canonical samhc.us surface. */
export function proxy(_request: NextRequest) {
  return NextResponse.next();
}
export const config = { matcher: ["/((?!_next|.*\\.).*)"] };
