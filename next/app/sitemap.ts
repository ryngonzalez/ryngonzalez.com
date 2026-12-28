import type { MetadataRoute } from "next"

import { siteConfig } from "@/app/src/config/site"
import { getAllPosts } from "@/app/src/db/blog"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllPosts()
  return [
    ...["", "/blog", "/bits"].map((path) => ({
      url: `${siteConfig.url}${path}`,
    })),
    ...posts.map(({ slug, metadata }) => ({
      url: `${siteConfig.url}/blog/${slug}`,
      lastModified: new Date(metadata.publishedDate),
    })),
  ]
}
