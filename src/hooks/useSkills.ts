import { useCallback, useEffect, useState } from 'react'
import { getRepoPath } from '../runtime/execution/executionConfig'
import { skillRegistry } from '../runtime/skills/skillRegistry'
import type { LoadedSkill } from '../runtime/skills/skillTypes'

function fetchSkills(): Promise<LoadedSkill[]> {
  return skillRegistry.refreshSkills(getRepoPath() ?? undefined)
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Failed to load skills'
}

export function useSkills() {
  const [skills, setSkills] = useState<LoadedSkill[]>(skillRegistry.listSkills())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setSkills(await fetchSkills())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchSkills()
      .then(list => {
        if (!cancelled) setSkills(list)
      })
      .catch(err => {
        if (!cancelled) setError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    const unsub = skillRegistry.subscribe(setSkills)
    return () => {
      cancelled = true
      unsub()
    }
  }, [])

  return { skills, loading, error, refresh }
}
