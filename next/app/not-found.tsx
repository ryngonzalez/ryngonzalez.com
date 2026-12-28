import Link from "next/link"

function NotFound() {
  return (
    <section className="max-w-2xl mx-auto flex flex-col gap-4 px-4 mt-8 mb-16">
      <h1 className="font-headline text-4xl md:text-6xl">Page not found</h1>
      <p>This page doesn't exist, or it may have moved.</p>
      <p className="flex gap-4">
        <Link href="/" className="underline">
          Go to the home page
        </Link>
        <Link href="/blog" className="underline">
          Read the blog
        </Link>
      </p>
    </section>
  )
}

export default NotFound
