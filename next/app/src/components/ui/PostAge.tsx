"use client"

import { useIsClient } from "usehooks-ts"

import { getAge } from "../../lib/getAge"

// Pages are built ahead of time, so the age is worked out in the browser.
// Otherwise it would stay frozen at the last deploy.
export function PostAge({ date }: { date: string }) {
  const isClient = useIsClient()

  return isClient ? <>({getAge(new Date(date), new Date())})</> : null
}
