import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Terminal } from 'lucide-react'

interface TerminalPanelProps {
  lines: string[]
  isLive?: boolean
}

function lineTone(line: string): string | undefined {
  if (/^(FAIL|\s*✗)/.test(line)) return 'error'
  if (/^(PASS|\s*✓)/.test(line)) return 'success'
  if (line.startsWith('$ ')) return 'command'
  return undefined
}

export function TerminalPanel({ lines, isLive = true }: TerminalPanelProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const outputRef = useRef<HTMLDivElement>(null)
  const followOutput = useRef(true)

  useEffect(() => {
    const output = outputRef.current
    if (isLive && output && followOutput.current) output.scrollTop = output.scrollHeight
  }, [isLive, lines.length])

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
  }

  return (
    <section className="os-terminal" aria-label="Command output">
      <header className="os-terminal-header">
        <span><Terminal size={14} /> Command output</span>
        <button type="button" className="os-text-button" onClick={() => void copyOutput()} disabled={!lines.length}>
          {copyStatus === 'copied' ? <Check size={13} /> : <Copy size={13} />}
          {copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Copy unavailable' : 'Copy output'}
        </button>
      </header>
      <div ref={outputRef} className="os-terminal-output scrollbar-thin" onScroll={event => {
        const output = event.currentTarget
        followOutput.current = output.scrollHeight - output.scrollTop - output.clientHeight < 24
      }}>
        {lines.length > 0 ? (
          <pre>{lines.map((line, index) => (
            <span key={index} data-tone={lineTone(line)}>{line}{'\n'}</span>
          ))}</pre>
        ) : (
          <p className="os-inspector-description">{isLive ? 'Waiting for output from this session.' : 'No output recorded for this session.'}</p>
        )}
      </div>
    </section>
  )
}
