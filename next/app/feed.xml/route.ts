import newsletter from "@/app/src/config/newsletter.json"
import { siteConfig } from "@/app/src/config/site"
import { getAllPosts, getBitsPosts } from "@/app/src/db/blog"

export const dynamic = "force-static"

const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }

function escapeXml(text: string) {
  return text.replace(/[&<>"]/g, (character) => entities[character])
}

export async function GET() {
  const [posts, bits] = await Promise.all([getAllPosts(), getBitsPosts()])
  const entries = [
    ...posts.map((post) => ({
      ...post.metadata,
      url: `${siteConfig.url}/blog/${post.slug}`,
      id: `${siteConfig.url}/blog/${post.slug}`,
    })),
    // Bits all live on one page, so the slug only makes the id unique
    ...bits.map((bit) => ({
      ...bit.metadata,
      url: `${siteConfig.url}/bits`,
      id: `${siteConfig.url}/bits#${bit.slug}`,
    })),
  ].sort(
    (a, b) =>
      new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime()
  )

  const items = entries.map(
    ({ title, subtitle, publishedDate, url, id }) => `
    <item>
      <title>${escapeXml(title)}</title>
      <link>${url}</link>
      <guid isPermaLink="false">${id}</guid>
      <pubDate>${new Date(publishedDate).toUTCString()}</pubDate>${
        subtitle
          ? `
      <description>${escapeXml(subtitle)}</description>`
          : ""
      }
    </item>`
  )

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(newsletter.name)}</title>
    <link>${siteConfig.url}/blog</link>
    <description>Writing, talks, podcasts and bits from Kathryn Gonzalez</description>
    <language>en</language>
    <atom:link href="${siteConfig.url}/feed.xml" rel="self" type="application/rss+xml"/>${items.join("")}
  </channel>
</rss>
`
  return new Response(feed, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  })
}
