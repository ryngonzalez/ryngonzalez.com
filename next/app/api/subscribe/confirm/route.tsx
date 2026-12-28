import { NextResponse } from "next/server"

import { addSubscriber, readToken } from "@/app/src/lib/newsletter"

export async function POST(request: Request) {
  const form = await request.formData()
  const redirect = (status: string) =>
    NextResponse.redirect(
      new URL(`/newsletter/confirm?status=${status}`, request.url),
      303
    )

  try {
    const email = readToken(form.get("token"))
    if (!email) {
      return redirect("expired")
    }
    await addSubscriber(email)
    return redirect("done")
  } catch (error) {
    console.error(error)
    return redirect("error")
  }
}
