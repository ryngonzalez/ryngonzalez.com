// Turns posts into draft emails in Resend. It never sends them to readers:
// review, test and send each draft from https://resend.com/broadcasts.
//
//   yarn newsletter <slug>          create a draft (needs RESEND_API_KEY)
//   yarn newsletter <slug> --html   print the email's HTML instead
//
// Production deploys run it with --new, which creates drafts for posts that
// don't have one yet and emails Kathryn a link to each.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { createElement as h } from "react"
import dotenv from "dotenv"
import { MDXRemote } from "next-mdx-remote"
import { serialize } from "next-mdx-remote/serialize"
import { renderToStaticMarkup } from "react-dom/server"
import remarkGfm from "remark-gfm"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
dotenv.config({ path: path.join(root, ".env.local") })

const newsletter = JSON.parse(
  fs.readFileSync(path.join(root, "app/src/config/newsletter.json"), "utf-8")
)

// Email clients ignore stylesheets, so every element carries its own styles
// and site-only props such as className are dropped.
const element =
  (tag, style) =>
  ({ children }) =>
    h(tag, { style }, children)

const heading = { lineHeight: 1.3, margin: "32px 0 12px" }
const quote = { borderLeft: "4px solid #e5e5e5", margin: "24px 0" }

const getComponents = (postUrl) => {
  const absolute = (url) => new URL(url, postUrl).href

  const Img = ({ src, alt }) =>
    h("img", {
      src: absolute(src),
      alt: alt ?? "",
      width: "100%",
      style: { maxWidth: "100%", height: "auto", borderRadius: 8 },
    })

  const SeeOnSite = ({ label }) =>
    h("p", null, h("a", { href: postUrl, style: { color: "#000" } }, label))

  return {
    h1: element("h2", heading),
    h2: element("h2", heading),
    h3: element("h3", heading),
    h4: element("h4", heading),
    h5: element("h5", heading),
    h6: element("h6", heading),
    p: element("p", { margin: "0 0 20px" }),
    li: element("li", { marginBottom: 8 }),
    blockquote: element("blockquote", { ...quote, paddingLeft: 16 }),
    BigBlockQuote: element("blockquote", {
      ...quote,
      paddingLeft: 16,
      fontSize: 22,
      fontWeight: "bold",
    }),
    a: ({ href, children }) =>
      h("a", { href: absolute(href), style: { color: "#000" } }, children),
    div: element("div"),
    pre: element("pre", {
      background: "#f5f5f5",
      borderRadius: 8,
      padding: 16,
      overflowX: "auto",
    }),
    code: element("code", { fontFamily: "monospace", fontSize: 14 }),
    img: Img,
    Image: Img,
    Figure: ({ src, caption }) =>
      h(
        "div",
        { style: { margin: "0 0 20px" } },
        h(Img, { src, alt: caption }),
        h("div", { style: { fontSize: 14, color: "#666" } }, caption)
      ),
    Video: ({ poster }) =>
      poster
        ? h("a", { href: postUrl }, h(Img, { src: poster, alt: "Watch video" }))
        : h(SeeOnSite, { label: "Watch the video on my site" }),
    Callout: element("div", {
      border: "1px solid #e5e5e5",
      borderRadius: 8,
      padding: 16,
      margin: "0 0 20px",
    }),
    StaticTweet: () => h(SeeOnSite, { label: "See the tweet on my site" }),
    Iframe: () => h(SeeOnSite, { label: "Watch the video on my site" }),
    LiveCode: () => h(SeeOnSite, { label: "Try the live code on my site" }),
  }
}

const small = { fontSize: 14, color: "#666" }

function findCollection(slug) {
  return ["posts", "bits"].find((name) =>
    fs.existsSync(path.join(root, "content", name, `${slug}.mdx`))
  )
}

async function readPost(collection, slug) {
  // Email clients drop iframes, and MDX only swaps out capitalized tags.
  const source = fs
    .readFileSync(
      path.join(root, "content", collection, `${slug}.mdx`),
      "utf-8"
    )
    .replace(/<(\/?)iframe/g, "<$1Iframe")
  return serialize(source, {
    parseFrontmatter: true,
    blockJS: false,
    mdxOptions: { remarkPlugins: [remarkGfm] },
    scope: { cn: () => "", styles: {} },
  })
}

function renderEmail(postUrl, { frontmatter, ...mdx }) {
  const body = renderToStaticMarkup(
    h(
      "div",
      {
        style: {
          fontFamily: "Helvetica, Arial, sans-serif",
          fontSize: 16,
          lineHeight: 1.6,
          color: "#000",
          maxWidth: 600,
          margin: "0 auto",
          padding: 16,
        },
      },
      h("p", { style: small }, newsletter.name),
      h(
        "h1",
        { style: { fontSize: 32, lineHeight: 1.2, margin: "0 0 8px" } },
        h(
          "a",
          { href: postUrl, style: { color: "#000", textDecoration: "none" } },
          frontmatter.title
        )
      ),
      frontmatter.subtitle &&
        h(
          "p",
          { style: { color: "#666", fontStyle: "italic", margin: "0 0 32px" } },
          frontmatter.subtitle
        ),
      h(MDXRemote, { ...mdx, components: getComponents(postUrl) }),
      h("hr", {
        style: { border: 0, borderTop: "1px solid #e5e5e5", margin: "32px 0" },
      }),
      h(
        "p",
        { style: small },
        h("a", { href: postUrl, style: { color: "#666" } }, "Read on my site"),
        " · ",
        h(
          "a",
          { href: "{{{RESEND_UNSUBSCRIBE_URL}}}", style: { color: "#666" } },
          "Unsubscribe"
        )
      )
    )
  )
  // React adds these to speed up web pages. They do nothing in an email.
  const html = body.replace(/<link rel="preload"[^>]*>/g, "")
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${html}</body></html>`
}

async function resend(method, endpoint, body) {
  const response = await fetch(`https://api.resend.com${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(`Resend said no: ${result.message}`)
  return result
}

const getPostUrl = (collection, slug) =>
  collection === "posts"
    ? `${newsletter.siteUrl}/blog/${slug}`
    : `${newsletter.siteUrl}/bits`

// Only shown in Resend. New posts are matched to existing drafts by this name,
// so renaming a draft there makes the next deploy create another one.
const getDraftName = (collection, slug) => `${collection}/${slug}`

async function createDraft(collection, slug, post) {
  const { title, subtitle } = post.frontmatter
  const { id } = await resend("POST", "/broadcasts", {
    name: getDraftName(collection, slug),
    subject: title,
    preview_text: subtitle,
    from: newsletter.from,
    reply_to: newsletter.replyTo,
    segment_id: newsletter.segmentId,
    topic_id: newsletter.topicId,
    html: renderEmail(getPostUrl(collection, slug), post),
  })
  return `https://resend.com/broadcasts/${id}`
}

async function listDraftNames() {
  const names = new Set()
  let after = ""
  while (true) {
    const page = await resend("GET", `/broadcasts?limit=100${after}`)
    page.data.forEach(({ name }) => names.add(name))
    if (!page.has_more) return names
    after = `&after=${page.data.at(-1).id}`
  }
}

async function draftNewPosts() {
  const existing = await listDraftNames()
  for (const collection of ["posts", "bits"]) {
    const files = fs.readdirSync(path.join(root, "content", collection))
    for (const file of files.filter((name) => name.endsWith(".mdx"))) {
      const slug = path.basename(file, ".mdx")
      const post = await readPost(collection, slug)
      const { title, publishedDate, newsletter: wanted } = post.frontmatter
      const isNew =
        new Date(publishedDate) >= new Date(newsletter.draftPostsSince)
      if (
        !isNew ||
        wanted === false ||
        existing.has(getDraftName(collection, slug))
      ) {
        continue
      }

      const draftUrl = await createDraft(collection, slug, post)
      console.log(`Newsletter draft for "${title}": ${draftUrl}`)
      await resend("POST", "/emails", {
        from: newsletter.from,
        to: [newsletter.replyTo],
        subject: `Newsletter draft ready: ${title}`,
        text: `The email version of "${title}" is ready.\n\nReview and send it: ${draftUrl}\n\nNothing goes to readers until you send it.`,
      })
    }
  }
}

const args = process.argv.slice(2)
const slug = args.find((arg) => !arg.startsWith("--"))

if (args.includes("--new")) {
  // Previews and local builds share the same Resend account, so skip them.
  if (process.env.VERCEL_ENV === "production") {
    // A newsletter problem shouldn't stop the site from deploying.
    await draftNewPosts().catch((error) =>
      console.error("Could not create newsletter drafts:", error)
    )
  }
} else {
  const collection = slug && findCollection(slug)
  if (!collection) {
    console.error(
      slug
        ? `No post or bit called "${slug}" in content/`
        : "Usage: yarn newsletter <slug> [--html]"
    )
    process.exit(1)
  }

  const post = await readPost(collection, slug)
  if (args.includes("--html")) {
    console.log(renderEmail(getPostUrl(collection, slug), post))
  } else if (!process.env.RESEND_API_KEY) {
    console.error("Add RESEND_API_KEY to next/.env.local first.")
    process.exit(1)
  } else {
    const draftUrl = await createDraft(collection, slug, post)
    console.log(`Draft created. Review and send it: ${draftUrl}`)
  }
}
