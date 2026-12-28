import type { Metadata } from "next"
import Link from "next/link"

import newsletter from "@/app/src/config/newsletter.json"

export const metadata: Metadata = {
  title: "Newsletter",
  robots: { index: false },
  referrer: "no-referrer",
}

const messages = {
  done: {
    title: "You're subscribed!",
    body: "Thanks for confirming. New posts will land in your inbox.",
  },
  expired: {
    title: "This link has expired",
    body: "Sign up again from the bottom of any blog post to get a new one.",
  },
  error: {
    title: "Something went wrong",
    body: "Please go back to the link in your email and try again.",
  },
}

export default async function Page({
  searchParams,
}: PageProps<"/newsletter/confirm">) {
  const { token, status } = await searchParams
  const message = messages[String(status)] ?? (token ? null : messages.expired)

  return (
    <section className="max-w-2xl mx-auto flex flex-col gap-4 px-4 mt-8 mb-16">
      <h1 className="font-headline text-4xl md:text-6xl">
        {message ? message.title : "One last step"}
      </h1>
      <p>
        {message
          ? message.body
          : `Confirm that you'd like to get ${newsletter.name} by email.`}
      </p>
      {message ? (
        <Link href="/blog" className="underline">
          Read the blog
        </Link>
      ) : (
        // A button rather than confirming on page load, because email security
        // scanners open links and would confirm on the reader's behalf.
        <form action="/api/subscribe/confirm" method="post">
          <input type="hidden" name="token" value={token} />
          <button
            type="submit"
            className="bg-black rounded-lg text-white py-2 px-3"
          >
            Confirm subscription
          </button>
        </form>
      )}
    </section>
  )
}
