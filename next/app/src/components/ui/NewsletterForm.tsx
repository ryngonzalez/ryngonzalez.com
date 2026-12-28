"use client"

import * as React from "react"
import { RotatingLines } from "react-loader-spinner"

export const useSubscribe = () => {
  const [state, dispatch] = React.useReducer(transition, FormState.Start)

  const handleSubmit = async (email?: string, website?: string) => {
    dispatch(FormEvent.Submit)
    try {
      await subscribe(email, website)
      dispatch(FormEvent.Saved)
    } catch (error) {
      dispatch(FormEvent.Errored)
    }
  }

  return [handleSubmit, { state, dispatch }] as const
}

export function subscribe(email?: string, website?: string) {
  if (!email) {
    return
  }
  return new Promise((resolve, reject) => {
    window
      .fetch(`/api/subscribe`, {
        method: "POST",
        body: JSON.stringify({ email, website }),
      })
      .then((response) => {
        if (response.ok) {
          resolve(response)
        } else {
          reject(response)
        }
      })
  })
}

export enum FormEvent {
  Change,
  Submit,
  Saved,
  Errored,
}

export enum FormState {
  Start,
  Loading,
  Done,
  Error,
}

const machine = {
  [FormState.Start]: {
    [FormEvent.Submit]: FormState.Loading,
  },
  [FormState.Loading]: {
    [FormEvent.Saved]: FormState.Done,
    [FormEvent.Errored]: FormState.Error,
  },
  [FormState.Done]: {
    [FormEvent.Change]: FormState.Start,
  },
  [FormState.Error]: {
    [FormEvent.Change]: FormState.Start,
    [FormEvent.Submit]: FormState.Loading,
  },
}

export const transition = (state: FormState, event: FormEvent): FormState => {
  return machine[state][event] ?? state
}

export function NewsletterForm() {
  const [subscribe, { state, dispatch }] = useSubscribe()

  const handleSubmit = (evt) => {
    evt.preventDefault()
    const email = evt.target.email.value
    return subscribe(email, evt.target.website.value)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex items-center">
        <input
          className="py-2 px-3 bg-input border-input focus:border-black mr-4 rounded-lg flex-grow-[0.5]"
          type="email"
          name="email"
          id="email"
          placeholder="Your email"
          required
        />
        <input
          className="hidden"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
        <button
          type="submit"
          className="bg-black rounded-lg text-white py-2 px-3"
        >
          {(state === FormState.Start || state === FormState.Error) && (
            <div>Subscribe</div>
          )}
          {state === FormState.Loading && (
            <div>
              <RotatingLines strokeColor="currentColor" width="20" />
            </div>
          )}
          {state === FormState.Done && "Almost there!"}
        </button>
      </div>
      {state === FormState.Done && (
        <p className="text-sm block">
          Thanks! Check your inbox and confirm your subscription to finish.
        </p>
      )}
      {state === FormState.Error && (
        <p className="text-sm text-red-800 block">
          There was an issue creating your newsletter subscription, please try
          again.
        </p>
      )}
    </form>
  )
}
