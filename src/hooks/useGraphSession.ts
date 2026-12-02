import { useState, useEffect } from 'react'
import { useTaskGraph } from '../context/TaskGraphContext'
import { getLocalStore } from '../runtime/store'
import { storedSessionToSessionData } from '../runtime/sessionProjection'
import { emptySessionData } from '../runtime/sessionStore'
import { taskGraphEngine } from '../runtime/taskGraphEngine'
import { executionCoordinator } from '../runtime/executionCoordinator'
import type { SessionData } from '../types'

interface LoadedSession {
  key: string
  session: SessionData
  fromStore: boolean
}

async function loadSession(projectId: string, taskId: string): Promise<Omit<LoadedSession, 'key'>> {
  const store = getLocalStore()
  if (!store.available) return { session: emptySessionData(taskId), fromStore: false }
  try {
    const sessions = await store.listSessions(projectId)
    const stored = sessions.find(s => s.nodeId === taskId)
    return {
      session: stored ? storedSessionToSessionData(stored, taskId) : emptySessionData(taskId),
      fromStore: true,
    }
  } catch {
    return { session: emptySessionData(taskId), fromStore: false }
  }
}

export function useGraphSession(taskId: string | undefined): {
  session: SessionData | null
  loading: boolean
  fromStore: boolean
} {
  const { activeProject } = useTaskGraph()
  const projectId = activeProject?.id
  const key = taskId && projectId ? `${projectId}|${taskId}` : null
  const [loaded, setLoaded] = useState<LoadedSession | null>(null)

  useEffect(() => {
    if (!key || !taskId || !projectId) return

    let cancelled = false
    const load = () =>
      loadSession(projectId, taskId).then(result => {
        if (!cancelled) setLoaded({ key, ...result })
      })

    void load()
    const unsub = taskGraphEngine.subscribe(() => {
      if (!cancelled) void load()
    })

    const poll = setInterval(() => {
      const { running, activeNodeId } = executionCoordinator.getState()
      if (running && activeNodeId === taskId && !cancelled) {
        void load()
      }
    }, 500)

    return () => {
      cancelled = true
      unsub()
      clearInterval(poll)
    }
  }, [key, taskId, projectId])

  const current = key && loaded?.key === key ? loaded : null
  return {
    session: current?.session ?? null,
    loading: key !== null && current === null,
    fromStore: current?.fromStore ?? false,
  }
}
