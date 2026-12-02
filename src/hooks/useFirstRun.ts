import { useState } from 'react'

const KEY = 'agentos.onboarded'

function readFirstRun(): boolean {
  try {
    return !localStorage.getItem(KEY)
  } catch {
    return false
  }
}

export function useFirstRun(): { isFirstRun: boolean; completeOnboarding: () => void } {
  const [isFirstRun, setIsFirstRun] = useState(readFirstRun)

  function completeOnboarding() {
    localStorage.setItem(KEY, '1')
    setIsFirstRun(false)
  }

  return { isFirstRun, completeOnboarding }
}
