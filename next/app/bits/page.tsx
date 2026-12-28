import { Suspense } from "react"

import { createHeading } from "../src/components/mdx/createHeading"
import { CustomMDX } from "../src/components/mdx/mdx"
import { Placeholder } from "../src/components/ui/Placeholder"
import { PostAge } from "../src/components/ui/PostAge"
import { getBitsPosts } from "../src/db/blog"

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

const BitsHeading = createHeading(3)

export default async function Page() {
  const bits = await getBitsPosts()
  return (
    <section className="max-w-2xl mx-auto flex flex-col gap-6 md:gap-12 px-4">
      <header className="flex flex-col gap-4 pb-8 leading-relaxed border-b border-border text-base md:text-lg">
        <h1 className="font-headline text-5xl md:text-6xl mb-2">
          <span className="block uppercase tracking-wider text-xl md:text-2xl">
            Bits:
          </span>
          Learnings, Makings, Threads
        </h1>
        <p>
          This is a space for the bits, the little things, the experiments, and
          the ideas that I want to document and share!
        </p>
      </header>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col">
          {bits.map((post) => (
            <article key={post.slug} className="flex flex-col gap-4">
              <BitsHeading
                className="text-3xl md:text-4xl font-headline"
                text={post.metadata.title}
              >
                {post.metadata.title}
                <span className="block md:inline font-mono uppercase text-base text-secondary-foreground ml-0 md:ml-4">
                  {formatDate(post.metadata.publishedDate)}{" "}
                  <PostAge date={post.metadata.publishedDate} />
                </span>
              </BitsHeading>
              <Suspense fallback={<Placeholder className="h-96" />}>
                <CustomMDX source={post.content} key={post.slug} />
              </Suspense>
            </article>
          ))}
        </div>
        <div className="relative w-full">
          <h3 className="relative left-1/2 -translate-x-1/2 inline-block px-8 py-4 mx-auto bg-background text-4xl font-headline text-center z-10">
            The End
          </h3>
          <hr className="absolute left-0 w-full top-1/2 z-0" />
        </div>
      </div>
    </section>
  )
}
