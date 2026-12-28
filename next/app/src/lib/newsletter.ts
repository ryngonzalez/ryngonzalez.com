import { createHash, createHmac, timingSafeEqual } from "crypto"

import newsletter from "../config/newsletter.json"

const HOUR = 60 * 60 * 1000
const LINK_LIFETIME = 72 * HOUR

function getApiKey() {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not set")
  }
  return apiKey
}

async function resend(
  method: "POST" | "PATCH",
  path: string,
  body?: unknown,
  headers: Record<string, string> = {}
) {
  const response = await fetch(`https://api.resend.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  })
  if (!response.ok) {
    const { name } = await response.json().catch(() => ({ name: "unknown" }))
    throw new Error(`Resend ${method} failed: ${response.status} ${name}`)
  }
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null
  const email = value.trim().toLowerCase()
  if (
    email.length > 254 ||
    !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)
  ) {
    return null
  }
  return email
}

// Confirmation links are signed rather than stored, so pending signups need no
// database. Rotating the API key invalidates links that haven't been used yet.
function sign(payload: string) {
  return createHmac("sha256", `newsletter-confirm:${getApiKey()}`)
    .update(payload)
    .digest()
}

export function createToken(email: string, expires: number) {
  const payload = Buffer.from(JSON.stringify({ email, expires })).toString(
    "base64url"
  )
  return `${payload}.${sign(payload).toString("base64url")}`
}

export function readToken(token: unknown): string | null {
  if (typeof token !== "string") return null
  const [payload, signature] = token.split(".")
  if (!payload || !signature) return null

  const expected = sign(payload)
  const actual = Buffer.from(signature, "base64url")
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null
  }

  const { email, expires } = JSON.parse(
    Buffer.from(payload, "base64url").toString()
  )
  return expires > Date.now() ? email : null
}

export async function sendConfirmation(email: string) {
  // Everything here is the same for a given address within the hour, so the
  // idempotency key stops the form being used to flood someone's inbox.
  const hour = Math.floor(Date.now() / HOUR)
  const token = createToken(email, hour * HOUR + LINK_LIFETIME)
  const url = `${newsletter.siteUrl}/newsletter/confirm?token=${token}`
  const id = createHash("sha256").update(email).digest("hex")

  await resend(
    "POST",
    "/emails",
    {
      from: newsletter.from,
      reply_to: newsletter.replyTo,
      to: [email],
      subject: `Confirm your subscription to ${newsletter.name}`,
      text: `Thanks for signing up for ${newsletter.name}!\n\nConfirm your subscription: ${url}\n\nIf you didn't sign up, you can ignore this email and you won't hear from me again.\n\nKathryn`,
      html: `<div style="font-family:sans-serif;font-size:16px;line-height:1.6;max-width:480px"><p>Thanks for signing up for ${newsletter.name}!</p><p><a href="${url}" style="display:inline-block;background:#000;color:#fff;border-radius:8px;padding:8px 14px;text-decoration:none">Confirm your subscription</a></p><p>If you didn't sign up, you can ignore this email and you won't hear from me again.</p><p>Kathryn</p></div>`,
    },
    { "Idempotency-Key": `newsletter-confirm/${id}/${hour}` }
  )
}

export async function addSubscriber(email: string) {
  const segments = [{ id: newsletter.segmentId }]
  const topics = [{ id: newsletter.topicId, subscription: "opt_in" }]

  try {
    await resend("POST", "/contacts", {
      email,
      unsubscribed: false,
      segments,
      topics,
    })
  } catch {
    // The contact may already exist, for example someone who unsubscribed and
    // came back. If the failure was something else, these calls fail too.
    const contact = `/contacts/${encodeURIComponent(email)}`
    await resend("PATCH", contact, { unsubscribed: false })
    await resend("PATCH", `${contact}/topics`, topics)
    await resend("POST", `${contact}/segments/${newsletter.segmentId}`)
  }
}
