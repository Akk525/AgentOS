import { useCallback, useEffect, useState } from 'react'
import type { AgentMemory, AgentMemoryType } from '../types/graph'
import { getLocalStore } from '../runtime/store'

interface LoadedMemories {
  key: string
  projectId: string
  memories: AgentMemory[]
}

export function useProjectMemories(projectId: string | null | undefined) {
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<AgentMemoryType | 'all'>('all')
  const [version, setVersion] = useState(0)
  const [loaded, setLoaded] = useState<LoadedMemories | null>(null)

  const query = searchQuery.trim()
  const key = projectId ? `${projectId}|${query}|${typeFilter}|${version}` : null

  useEffect(() => {
    if (!key || !projectId) return
    let cancelled = false
    const store = getLocalStore()
    const request = query
      ? store.searchMemories({ projectId, query, limit: 100 })
      : store.listMemories({
          projectId,
          memoryType: typeFilter === 'all' ? undefined : typeFilter,
          limit: 200,
        })
    void request
      .then(memories => {
        if (!cancelled) setLoaded({ key, projectId, memories })
      })
      .catch(() => {
        if (!cancelled) setLoaded({ key, projectId, memories: [] })
      })
    return () => {
      cancelled = true
    }
  }, [key, projectId, query, typeFilter])

  const refresh = useCallback(() => setVersion(v => v + 1), [])

  return {
    // Keep showing the previous results for this project while a new query loads
    memories: projectId && loaded?.projectId === projectId ? loaded.memories : [],
    loading: key !== null && loaded?.key !== key,
    searchQuery,
    setSearchQuery,
    typeFilter,
    setTypeFilter,
    refresh,
  }
}
