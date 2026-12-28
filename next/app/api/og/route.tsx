import { readFile } from "node:fs/promises"
import path from "node:path"
import { ImageResponse } from "next/og"

import { siteConfig } from "@/app/src/config/site"
import { cn } from "@/app/src/lib/utils"

const fontName = "Boogaloo-Regular"
const headshotFile = readFile(
  path.join(process.cwd(), "public/stickers/headshot.jpg")
)
const fontFile = readFile(
  path.join(process.cwd(), "public/Boogaloo-Regular.ttf")
)

function toDataUrl(image: Buffer, type: string) {
  return `data:${type};base64,${image.toString("base64")}`
}

// The image parameter comes from the URL, so only load our own post images.
// Otherwise anyone could put any picture in a preview with Kathryn's name on it.
async function getPostImage(image: string | null, requestUrl: string) {
  if (!image) return
  const { origin } = new URL(requestUrl)
  const url = new URL(image, origin)
  if (url.origin !== origin || !url.pathname.startsWith("/blog/images/")) return

  const response = await fetch(url)
  const type = response.headers.get("content-type")
  if (!response.ok || !type?.startsWith("image/")) return
  return toDataUrl(Buffer.from(await response.arrayBuffer()), type)
}

export async function GET(request: Request) {
  try {
    // Load the image and font data
    const headshot = toDataUrl(await headshotFile, "image/jpeg")
    const fontData = await fontFile

    // Parse the URL query parameters
    const { searchParams } = new URL(request.url)

    const hasTitle = searchParams.has("title")
    const title = hasTitle ? searchParams.get("title") : undefined

    const postImage = await getPostImage(searchParams.get("image"), request.url)
    const hasImage = Boolean(postImage)

    const hasDate = searchParams.has("date")
    const date = hasDate ? searchParams.get("date") : undefined

    return new ImageResponse(
      (
        <div
          style={{
            background: "white",
            gap: 16,
          }}
          tw={cn(
            "font-bold px-12 py-8 flex items-center justify-center flex-col flex-nowrap text-center h-full w-full",
            "items-start"
          )}
        >
          <div
            tw="flex items-center"
            style={{
              gap: hasTitle ? 32 : 64,
            }}
          >
            <div
              tw="rounded-full border-[8px] shadow-lg shadow-black/40"
              style={{ display: "flex" }}
            >
              <img
                alt="Kathryn Gonzalez"
                height={hasTitle ? 128 : 200}
                width={hasTitle ? 128 : 200}
                src={headshot}
                tw="relative rounded-full"
              />
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                color: "black",
                alignItems: "flex-start",
              }}
            >
              <div
                style={{
                  fontSize: hasTitle ? 72 : 128,
                  color: "black",
                  fontFamily: fontName,
                }}
              >
                Kathryn Gonzalez
              </div>
              {hasTitle ? (
                <div style={{ fontSize: 36, opacity: 0.5 }}>
                  ryngonzalez.com
                </div>
              ) : (
                <div
                  style={{
                    fontSize: 48,
                    textAlign: "left",
                    opacity: 0.5,
                  }}
                >
                  {siteConfig.subtitle}
                </div>
              )}
            </div>
          </div>
          {title && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: 60,
                fontStyle: "normal",
                letterSpacing: "-0.025em",
                color: "black",
                marginTop: 32,
                textAlign: "center",
                lineHeight: 1.4,
                whiteSpace: "pre-wrap",
                alignItems: "flex-start",
                gap: hasImage ? 32 : 64,
              }}
            >
              <div
                style={{
                  width: 1100,
                  borderTop: "4px solid black",
                  opacity: 0.1,
                }}
              ></div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 48,
                }}
              >
                {postImage && (
                  <img
                    src={postImage}
                    alt=""
                    height={280}
                    width={480}
                    style={{ objectFit: "cover", objectPosition: "top" }}
                    tw="shadow-lg shadow-black/40 rounded-xl mt-4 border-2 border-white/10"
                  />
                )}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    gap: 0,
                  }}
                >
                  <div style={{ fontSize: 32, letterSpacing: 4, opacity: 0.5 }}>
                    POST
                  </div>
                  <div
                    style={{
                      fontSize: 56,
                      textAlign: hasImage ? "left" : "center",
                      maxWidth: hasImage ? 600 : 1200,
                      wordWrap: "break-word",
                    }}
                  >
                    {title.length > 100 ? `${title.slice(0, 100)}…` : title}
                  </div>
                  {hasDate && (
                    <div style={{ fontSize: 32, opacity: 0.5 }}>{date}</div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ),
      {
        width: 1200,
        height: 630,
        fonts: [
          {
            name: fontName,
            data: fontData,
            style: "normal",
          },
        ],
      }
    )
  } catch (e: any) {
    console.log(`${e.message}`)
    return new Response(`Failed to generate the image`, {
      status: 500,
    })
  }
}
