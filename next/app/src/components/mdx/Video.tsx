"use client"

import { useEffect, useRef } from "react"

import { cn } from "../../lib/utils"

// Browsers download every autoplaying video as soon as the page opens, even
// hidden ones. Instead, load and play each one only as it nears the screen.
export function Video({
  className,
  autoPlay,
  muted,
  ...props
}: React.ComponentProps<"video">) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current
    if (!video || !autoPlay) return

    // React doesn't write `muted` into the server's HTML, and browsers block
    // sound from starting by itself
    video.muted = Boolean(muted)

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Rejects when the browser disallows autoplay, such as in low power
          // mode. The poster stays up.
          video.play().catch(() => {})
        } else {
          video.pause()
        }
      },
      { rootMargin: "300px" }
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [autoPlay, muted])

  return (
    <video
      ref={ref}
      className={cn("mb-4 mx-auto", className)}
      playsInline
      muted={muted}
      preload={autoPlay ? "none" : undefined}
      {...props}
    />
  )
}
