import { ArrowLeft, History, MessageSquarePlus, Pause, Play, UserCheck } from 'lucide-react'
import type { SessionMode } from '../../types'

interface SessionControlsProps {
  sessionMode: SessionMode
  onPause: () => void
  onResume: () => void
  onInject: () => void
  onTakeover: () => void
  onReturnToAgent: () => void
  onReplay: () => void
  isRunning: boolean
}

export function SessionControls({
  sessionMode, onPause, onResume, onInject, onTakeover, onReturnToAgent, onReplay, isRunning,
}: SessionControlsProps) {
  const isHumanControlled = sessionMode === 'human_controlled'
  const isPaused = sessionMode === 'paused'

  return (
    <div className="os-session-controls" aria-label="Session controls">
      <div>
        {isHumanControlled ? (
          <button type="button" className="os-button os-button-secondary" onClick={onReturnToAgent}>
            <ArrowLeft size={14} />
            Return to agent
          </button>
        ) : (
          <>
            <button type="button" className="os-button os-button-secondary"
                onClick={isPaused ? onResume : onPause} disabled={!isRunning && !isPaused}>
              {isPaused ? <Play size={13} /> : <Pause size={13} />}
              {isPaused ? 'Resume' : 'Pause'}
            </button>
            <button type="button" className="os-button os-button-secondary" onClick={onInject} disabled={!isRunning}>
              <MessageSquarePlus size={14} />
              Add instruction
            </button>
            <button type="button" className="os-button os-button-secondary" onClick={onTakeover} disabled={!isRunning}>
              <UserCheck size={14} />
              Take control
            </button>
          </>
        )}
        {(isPaused || isHumanControlled) && <span className="os-session-state">{isPaused ? 'Paused' : 'Manual control'}</span>}
      </div>
      <button type="button" className="os-button os-button-secondary" onClick={onReplay}>
        <History size={14} />
        Replay
      </button>
    </div>
  )
}
