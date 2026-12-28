"use client"

import { useEffect, useState } from "react"

import { getAge } from "../../lib/getAge"

// Pages are built ahead of time, so the age is worked out in the browser.
// Otherwise it would stay frozen at the last deploy.
export function PostAge({ date }: { date: string }) {
  const [age, setAge] = useState<string>()

  useEffect(() => setAge(getAge(new Date(date), new Date())), [date])

  return age ? <>({age})</> : null
}
