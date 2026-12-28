import { NextResponse } from "next/server"

import { normalizeEmail, sendConfirmation } from "@/app/src/lib/newsletter"

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const email = normalizeEmail(body?.email)
  if (!email) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 })
  }

  // Hidden field that only bots fill in
  if (body.website) {
    return NextResponse.json({ ok: true })
  }

  try {
    await sendConfirmation(email)
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: "Could not sign up" }, { status: 502 })
  }
}
