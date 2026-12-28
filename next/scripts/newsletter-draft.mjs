// Turns a post into a draft email in Resend. It never sends anything: review,
// test and send the draft from https://resend.com/broadcasts.
//
//   yarn newsletter <slug>          create the draft (needs RESEND_API_KEY)
//   yarn newsletter <slug> --html   print the email's HTML instead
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

function fail(message) {
  console.error(message)
  process.exit(1)
}

const args = process.argv.slice(2)
const slug = args.find((arg) => !arg.startsWith("--"))
if (!slug) fail("Usage: yarn newsletter <slug> [--html]")

const collection = ["posts", "bits"].find((name) =>
  fs.existsSync(path.join(root, "content", name, `${slug}.mdx`))
)
if (!collection) fail(`No post or bit called "${slug}" in content/`)

const postUrl =
  collection === "posts"
    ? `${newsletter.siteUrl}/blog/${slug}`
    : `${newsletter.siteUrl}/bits`
const absolute = (url) => new URL(url, postUrl).href

// Email clients ignore stylesheets, so every element carries its own styles
// and site-only props such as className are dropped.
const element =
  (tag, style) =>
  ({ children }) =>
    h(tag, { style }, children)

const Img = ({ src, alt }) =>
  h("img", {
    src: absolute(src),
    alt: alt ?? "",
    width: "100%",
    style: { maxWidth: "100%", height: "auto", borderRadius: 8 },
  })

const SeeOnSite = ({ label }) =>
  h("p", null, h("a", { href: postUrl, style: { color: "#000" } }, label))

const heading = { lineHeight: 1.3, margin: "32px 0 12px" }
const quote = { borderLeft: "4px solid #e5e5e5", margin: "24px 0" }

const components = {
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

// Email clients drop iframes, and MDX only swaps out capitalized tags.
const source = fs
  .readFileSync(path.join(root, "content", collection, `${slug}.mdx`), "utf-8")
  .replace(/<(\/?)iframe/g, "<$1Iframe")
const { frontmatter, ...mdx } = await serialize(source, {
  parseFrontmatter: true,
  blockJS: false,
  mdxOptions: { remarkPlugins: [remarkGfm] },
  scope: { cn: () => "", styles: {} },
})

const small = { fontSize: 14, color: "#666" }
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
    h(MDXRemote, { ...mdx, components }),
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
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${body}</body></html>`

if (args.includes("--html")) {
  console.log(html)
  process.exit()
}

if (!process.env.RESEND_API_KEY) {
  fail("Add RESEND_API_KEY to next/.env.local first.")
}

const response = await fetch("https://api.resend.com/broadcasts", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    name: frontmatter.title,
    subject: frontmatter.title,
    preview_text: frontmatter.subtitle,
    from: newsletter.from,
    reply_to: newsletter.replyTo,
    segment_id: newsletter.segmentId,
    topic_id: newsletter.topicId,
    html,
  }),
})
const result = await response.json()
if (!response.ok) fail(`Resend said no: ${result.message}`)

console.log(
  `Draft created. Review and send it: https://resend.com/broadcasts/${result.id}`
)
