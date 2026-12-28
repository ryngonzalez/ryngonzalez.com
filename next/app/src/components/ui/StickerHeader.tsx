"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { AnimatePresence, motion } from "framer-motion"
import { useClickAnyWhere, useMediaQuery } from "usehooks-ts"

import Avatar from "@/app/src/components/ui/Avatar"
import { getRandomNumberInRange } from "@/app/src/lib/getRandomNumberInRange"
import { cn } from "@/app/src/lib/utils"

import { useRotationVelocity } from "../../lib/useRotationVelocity"

function DotPattern() {
  return (
    <svg className="absolute top-0 left-0 w-full h-full">
      <pattern
        id="pattern-circles"
        x="0"
        y="0"
        width="20"
        height="20"
        patternUnits="userSpaceOnUse"
        patternContentUnits="userSpaceOnUse"
      >
        <circle
          id="pattern-circle"
          cx="8"
          cy="8"
          r="1.6257413380501518"
          className="fill-primary/20"
        ></circle>
      </pattern>

      <rect
        id="rect"
        x="0"
        y="0"
        width="100%"
        height="100%"
        fill="url(#pattern-circles)"
      ></rect>
    </svg>
  )
}

// How much a sticker grows while it's hovered or dragged
const ACTIVE_SCALE = 1.8

// Half the on-screen width of an active sticker's caption, plus some breathing room
const CAPTION_REACH = 150

function Sticker({
  children,
  caption,
  className,
  size = 1,
}: {
  children: React.ReactNode
  caption?: string
  /** Where the center of the sticker sits, as `left-*` and `top-*` classes */
  className?: string
  /** Width relative to the panel's `--sticker` size */
  size?: number
}) {
  const itemRef = useRef<HTMLDivElement | null>(null)

  // Manage state of stickers
  const [isDragging, setIsDragging] = useState<Boolean>(false)
  const [isCaptionVisible, setIsCaptionVisible] = useState<Boolean>(false)
  const [isModal, setIsModal] = useState<Boolean>(false)

  // Set up initial values persisted in state even while dragging
  const [initialRotation] = useState<number>(getRandomNumberInRange(-15, 15))
  const [initialY] = useState<number>(getRandomNumberInRange(-5, 5))

  // How far an opened sticker moves to reach the middle of the screen
  const [modalX, setModalX] = useState<number>(0)

  // How far a caption shifts so it isn't cut off by the edge of the screen
  const [captionX, setCaptionX] = useState<number>(0)

  // Handle smaller devices with different behavior
  const matches = useMediaQuery("(max-width: 768px)")

  function onOpen() {
    if (matches) {
      const rect = itemRef.current?.getBoundingClientRect()
      if (rect) {
        const screenCenter = document.documentElement.clientWidth / 2
        setModalX(screenCenter - (rect.left + rect.width / 2))
        setCaptionX(0)
      }
      setIsModal(!isModal)
      setIsCaptionVisible(!isModal)
    }
  }

  function onStart() {
    if (!matches) {
      // setDirty && setDirty(true)
      const rect = itemRef.current?.getBoundingClientRect()
      if (rect) {
        const center = rect.left + rect.width / 2
        const maxCenter = document.documentElement.clientWidth - CAPTION_REACH
        const target = Math.max(CAPTION_REACH, Math.min(center, maxCenter))
        setCaptionX((target - center) / ACTIVE_SCALE)
      }
      setIsCaptionVisible(true)
      setIsDragging(true)
    }
  }

  function onEnd() {
    if (!matches) {
      setIsCaptionVisible(false)
      setIsDragging(false)
    }
  }

  useClickAnyWhere((e) => {
    if (
      e.target != itemRef.current &&
      !itemRef.current?.contains(e.target as Node) &&
      isModal &&
      matches
    ) {
      setIsModal(false)
      setIsCaptionVisible(false)
    }
  })

  // Setup rotation based on speed of drag
  const { rotate, x } = useRotationVelocity(initialRotation)

  const stickerVariants = {
    default: {},
    modal: {
      x: modalX,
      rotate: 0,
      scale: 1.4,
      zIndex: 1000,
    },
    dragging: {
      scale: ACTIVE_SCALE,
      zIndex: 1000,
    },
  }

  return (
    // A zero-size anchor that the sticker is centered on. It has no transform or
    // z-index, so an active sticker can still rise above the others.
    <div
      className={cn(
        "absolute flex h-0 w-0 items-center justify-center",
        className
      )}
    >
      <motion.div
        ref={itemRef}
        variants={{
          hidden: {
            opacity: 0,
            scale: 0.9,
            y: 10,
          },
          shown: {
            opacity: 1,
            scale: 1,
            y: initialY,
          },
        }}
        style={{
          zIndex: isModal || isDragging ? 1000 : undefined,
          width: `calc(var(--sticker) * ${size})`,
        }}
        className="relative shrink-0 cursor-grab active:cursor-grabbing"
      >
        <motion.div
          variants={stickerVariants}
          className="relative drop-shadow-lg"
          drag={!matches}
          dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
          dragTransition={{
            power: 0.1,
            bounceStiffness: 200,
          }}
          dragElastic={0.8}
          style={{
            rotate: isModal ? 0 : rotate,
            x,
          }}
          animate={
            matches
              ? isModal
                ? "modal"
                : "default"
              : isDragging
                ? "dragging"
                : "default"
          }
          onTap={onOpen}
          onHoverStart={onStart}
          onHoverEnd={onEnd}
          onDragEnd={onEnd}
        >
          <div className="pointer-events-none select-none">{children}</div>

          <AnimatePresence>
            {caption && caption.length > 0 && isCaptionVisible && (
              <motion.div
                key="child"
                initial={{ opacity: 0, y: -48, scale: 0.5 }}
                animate={{ opacity: 1, y: 0, scale: 0.9 }}
                exit={{ opacity: 0, y: -48, scale: 0.5 }}
                style={{
                  left: `calc(50% + ${captionX}px)`,
                  x: `-50%`,
                }}
                className={cn(
                  "pointer-events-none max-w-screen-sm select-none z-10 absolute top-full mx-auto text-[10px] text-center bg-white/95 backdrop-blur-3xl text-black mt-2 py-2 px-3 text-balance rounded-sm min-w-[160px]"
                )}
              >
                {caption}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  )
}

function StickerHeader({ className }: { className?: string }) {
  const [resetIndex, setResetIndex] = useState<number>(0)

  const container = {
    hidden: { opacity: 0 },
    shown: {
      opacity: 1,
      transition: {
        delayChilcren: 0,
        staggerChildren: 0.1,
      },
    },
  }

  return (
    <div
      key={resetIndex}
      className={cn(
        "relative w-full min-h-72 bg-secondary rounded-3xl p-6 @container",
        className
      )}
    >
      <div className="absolute inset-6">
        <DotPattern />
      </div>
      {/*
        Each sticker has a set spot, given as a percentage of this area: three
        loose rows in a narrow panel, and a zigzag in a wide one. Sizes follow
        the panel's width, so stickers never outgrow the space between spots.
      */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="shown"
        className="absolute inset-6 mx-auto max-w-[880px] [--sticker:clamp(72px,30cqw,88px)] @xl:[--sticker:clamp(80px,14cqw,100px)]"
      >
        <Sticker
          caption="I've been on many podcasts like Design Details to talk about design-systems!"
          size={0.8}
          className="left-[11%] top-[12%] @xl:left-[5%] @xl:top-[30%]"
        >
          <Image
            src="/stickers/design-details.jpg"
            alt="Image of Design Details Podcast cover"
            draggable={false}
            width={100}
            height={100}
            className="w-full rounded-md"
          />
        </Sticker>
        <Sticker
          caption="It's me, Kathryn!"
          className="left-[49%] top-[58%] @xl:left-[19%] @xl:top-[74%]"
        >
          <Avatar
            src="/stickers/headshot.jpg"
            alt="Image of Kathryn Gonzalez"
            className="h-auto w-full"
          />
        </Sticker>
        <Sticker
          caption="I grew up in South Carolina, and like our motto says—&ldquo;While I breathe I hope.&rdquo;"
          className="left-[50%] top-[14%] @xl:left-[34%] @xl:top-[24%]"
        >
          <img
            src="/stickers/south-carolina.svg"
            alt="South Carolina state flag"
            className="w-full"
            draggable={false}
          />
        </Sticker>
        <Sticker
          caption="I joined DoorDash in 2015 as it's first product designer and frontend engineer, when it was just a handful of employees."
          className="left-[88%] top-[9%] @xl:left-[50%] @xl:top-[72%]"
        >
          <img
            src="/stickers/doordash.svg"
            alt="DoorDash logo"
            className="w-full"
            draggable={false}
          />
        </Sticker>
        <Sticker
          caption="I'm a proud trans and bi-woman that lives in San Francisco!"
          className="left-[12%] top-[49%] @xl:left-[65%] @xl:top-[22%]"
        >
          <img
            src="/stickers/flag.svg"
            alt="Progress pride flag"
            className="w-full"
            draggable={false}
          />
        </Sticker>
        <Sticker
          caption="Go Blue! I was a two-time dropout from the University of Michigan's engineering school to join startups like DoorDash :)"
          size={1.1}
          className="left-[13%] top-[87%] @xl:left-[80%] @xl:top-[76%]"
        >
          <img
            src="/stickers/michigan.svg"
            alt="University of Michigan wolverine"
            className="w-full"
            draggable={false}
          />
        </Sticker>
        <Sticker
          caption="I spoke at Figma's Config 2023 conference, talking about design systems and AI!"
          className="left-[86%] top-[67%] @xl:left-[94%] @xl:top-[32%]"
        >
          <img
            src="/stickers/config.svg"
            alt="Speaker badge from Figma's Config 2023"
            className="w-full"
            draggable={false}
          />
        </Sticker>
      </motion.div>
    </div>
  )
}

export default StickerHeader
