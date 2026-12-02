import { useEffect, useRef, useState } from 'react'
import { ArrowRight, LoaderCircle, X } from 'lucide-react'
import { planFromGoal } from '../../runtime/mockPlanner'
import { recallContext } from '../../runtime/memory/recallContext'
import { orchestratorRuntime } from '../../runtime/orchestratorRuntime'
import { getLocalStore } from '../../runtime/store'
import { providerRegistry } from '../../runtime/providers/providerRegistry'
import { PROVIDER_DEFAULT_MODELS } from '../../runtime/inference/modelRouting'
import { InferenceError } from '../../runtime/inference/types'
import type { GovernanceMode } from '../../types/graph'
import type { ProviderHealth } from '../../types'
import type { PlanningPhase } from '../../runtime/agents/plannerAgent'

type OverlayState = 'idle' | 'planning' | 'error'

const GOVERNANCE_OPTIONS: { value: GovernanceMode; label: string; hint: string }[] = [
  { value: 'assisted', label: 'Assisted', hint: 'Auto build/test/review; you approve merge' },
  { value: 'manual', label: 'Manual', hint: 'You run each stage; merge needs approval' },
  { value: 'autonomous', label: 'Autonomous', hint: 'Auto through review; merge without click' },
  { value: 'full_auto', label: 'Full Auto', hint: 'Minimal gates; auto-merge on reviewer approve' },
]

const PROVIDER_OPTIONS = [
  { id: 'ollama', label: 'Ollama (local)' },
  { id: 'anthropic', label: 'Anthropic' },
  { id: 'openai', label: 'OpenAI' },
] as const

const phaseLabels: Record<PlanningPhase, string> = {
  calling_provider: 'Contacting provider',
  parsing_plan: 'Checking the plan',
  writing_graph: 'Creating task cards',
}

function providerHint(providerId: string, health: ProviderHealth | null): string | null {
  if (!health) return null
  if (health.state === 'connected' || health.state === 'latency_high') return null
  if (providerId === 'ollama' && health.state === 'unreachable') {
    return 'Start Ollama locally (ollama serve) and pull a model.'
  }
  if (health.state === 'unconfigured' || health.state === 'unauthorized') {
    if (providerId === 'ollama') return 'Ollama is not reachable on localhost:11434.'
    return `Set VITE_${providerId.toUpperCase()}_API_KEY in your environment.`
  }
  return health.errorMessage ?? `${providerId} is not available.`
}

function formatInferenceError(err: unknown, providerId: string): string {
  if (err instanceof InferenceError) {
    if (err.code === 'unconfigured') {
      return providerId === 'ollama'
        ? `${err.message} Start Ollama locally (ollama serve).`
        : `${err.message} Set VITE_${providerId.toUpperCase()}_API_KEY.`
    }
    return err.message
  }
  if (err instanceof Error) return err.message
  return 'Failed to create plan'
}

interface GoalEntryOverlayProps {
  onComplete: () => void
  onClose?: () => void
}

export function GoalEntryOverlay({ onComplete, onClose }: GoalEntryOverlayProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [goalText, setGoalText] = useState('')
  const [governanceMode, setGovernanceMode] = useState<GovernanceMode>('assisted')
  const [providerId, setProviderId] = useState('ollama')
  const [modelId, setModelId] = useState(PROVIDER_DEFAULT_MODELS.ollama)
  const [availableModels, setAvailableModels] = useState<string[]>([])
  const [providerHealth, setProviderHealth] = useState<ProviderHealth | null>(null)
  const [checkingProvider, setCheckingProvider] = useState(true)
  const [overlayState, setOverlayState] = useState<OverlayState>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [planningPhase, setPlanningPhase] = useState<PlanningPhase | null>(null)

  useEffect(() => {
    const bridge = providerRegistry.get(providerId)
    if (!bridge) return
    let cancelled = false

    void Promise.all([bridge.ping(), bridge.getModels()]).then(([health, models]) => {
      if (cancelled) return
      const modelList = models.length ? models : [PROVIDER_DEFAULT_MODELS[providerId] ?? 'default']
      setProviderHealth(health)
      setAvailableModels(modelList)
      setModelId(previous => modelList.includes(previous) ? previous : modelList[0])
    }).catch(() => {
      if (!cancelled) {
        setProviderHealth({
   providerId,
          name: bridge.name,
          state: 'unreachable',
          endpoint: '',
          apiKeyPresent: false,
          discoveredModels: [],
          latencyMs: null,
          lastPingedAt: new Date().toISOString(),
          errorMessage: 'Could not check provider availability.',
        })
      }
    }).finally(() => {
      if (!cancelled) setCheckingProvider(false)
    })

    return () => { cancelled = true }
  }, [providerId])

  const providerUnavailable = providerHealth !== null &&
    providerHealth.state !== 'connected' &&
    providerHealth.state !== 'latency_high'

  const hint = providerHint(providerId, providerHealth)

  async function handleSubmit() {
    const trimmed = goalText.trim()
    if (!trimmed || overlayState === 'planning' || providerUnavailable || checkingProvider) return

    setOverlayState('planning')
    setErrorMessage('')
    setPlanningPhase(null)

    try {
      let recalledMemory: string | undefined
      const projects = await getLocalStore().listProjects()
      if (projects.length > 0) {
        const latest = [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
        const recall = await recallContext({
          projectId: latest.id,
          agentRole: 'planner',
          query: trimmed,
          limit: 5,
        })
        recalledMemory = recall.formattedBlock || undefined
      }

      await planFromGoal(trimmed, {
        governanceMode,
        providerId,
        modelId,
        onPhase: phase => setPlanningPhase(phase),
        recalledMemory,
      })
      await orchestratorRuntime.refreshFromStore()
      onComplete()
    } catch (err) {
      setOverlayState('error')
      setErrorMessage(formatInferenceError(err, providerId))
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const planning = overlayState === 'planning'
  const modelOptions = availableModels.length > 0 ? availableModels : [modelId]

  return (
    <dialog ref={dialogRef} className="os-dialog" aria-labelledby="goal-entry-title"
      onCancel={event => {
        event.preventDefault()
        if (!planning) onClose?.()
      }}>
      <header className="os-dialog-header">
        <div>
          <h2 id="goal-entry-title">New goal</h2>
          <p>Describe the outcome you want. The planner will break it into tasks.</p>
        </div>
        {onClose && (
          <button type="button" className="os-icon-button" onClick={onClose} disabled={planning} aria-label="Close new goal">
            <X size={17} />
          </button>
        )}
      </header>
      <form onSubmit={event => { event.preventDefault(); void handleSubmit() }} aria-busy={planning}>
        <fieldset className="os-dialog-fields" disabled={planning}>
          <label>
            Goal
            <textarea autoFocus value={goalText} onChange={event => setGoalText(event.target.value)}
              rows={4} placeholder="Add CSV export to the reports page, with tests for large datasets." />
          </label>
          <div className="os-dialog-row">
            <label>
              Provider
              <select value={providerId} onChange={event => {
   setCheckingProvider(true)
                setProviderId(event.target.value)
                setAvailableModels([])
   setProviderHealth(null)
                setModelId(PROVIDER_DEFAULT_MODELS[event.target.value] ?? '')
              }}>
                {PROVIDER_OPTIONS.map(provider => <option key={provider.id} value={provider.id}>{provider.label}</option>)}
              </select>
            </label>
            <label>
              Model
              <select value={modelId} onChange={event => setModelId(event.target.value)}>
                {modelOptions.map(model => <option key={model} value={model}>{model}</option>)}
              </select>
            </label>
          </div>
          {(checkingProvider || hint) && <p className="os-dialog-provider" role="status">{checkingProvider ? 'Checking provider…' : hint}</p>}
          <label>
            Governance
            <select value={governanceMode} onChange={event => setGovernanceMode(event.target.value as GovernanceMode)}>
              {GOVERNANCE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <span>{GOVERNANCE_OPTIONS.find(option => option.value === governanceMode)?.hint}</span>
          </label>
        </fieldset>
        {overlayState === 'error' && <p className="os-dialog-error" role="alert">{errorMessage}</p>}
        <footer className="os-dialog-footer">
          {onClose && <button type="button" className="os-button os-button-secondary" disabled={planning} onClick={onClose}>Cancel</button>}
          <button type="submit" className="os-button os-button-primary"
            disabled={planning || !goalText.trim() || providerUnavailable || checkingProvider}>
            {planning ? (
              <><LoaderCircle size={15} className="os-spinner" />{planningPhase ? phaseLabels[planningPhase] : 'Creating plan'}…</>
            ) : <>Create plan <ArrowRight size={15} /></>}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
