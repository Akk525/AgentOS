import type { Provider, ProviderHealth, ProviderStatus } from '../types'
import { providerRegistry } from './providers/providerRegistry'

function healthStateToStatus(state: ProviderHealth['state']): ProviderStatus {
  switch (state) {
    case 'connected':
    case 'latency_high':
      return 'connected'
    case 'connecting':
      return 'disconnected'
    case 'unauthorized':
      return 'error'
    case 'unconfigured':
      return 'unconfigured'
    default:
      return 'disconnected'
  }
}

function bridgeDefaultModel(providerId: string): string {
  switch (providerId) {
    case 'anthropic':
      return 'claude-sonnet-4-6'
    case 'openai':
      return 'gpt-4o'
    case 'ollama':
      return 'llama3.3:70b'
    default:
      return 'default'
  }
}

export function healthToProvider(health: ProviderHealth): Provider {
  return {
    id: health.providerId,
    name: health.name,
    status: healthStateToStatus(health.state),
    baseUrl: health.endpoint,
    defaultModel: health.discoveredModels[0] ?? bridgeDefaultModel(health.providerId),
    models: health.discoveredModels,
    apiKeySet: health.apiKeyPresent,
    latencyMs: health.latencyMs ?? undefined,
    requestsToday: 0,
    costToday: 0,
  }
}

const PROVIDER_ENDPOINTS: Record<string, string> = {
  anthropic: 'https://api.anthropic.com',
  openai: 'https://api.openai.com',
  ollama: 'http://localhost:11434',
}

export function registryProvidersToUi(healthMap: Record<string, ProviderHealth>): Provider[] {
  const bridges = providerRegistry.getAll()
  return bridges.map(bridge => {
    const health = healthMap[bridge.providerId]
    if (health) return healthToProvider(health)
    return {
      id: bridge.providerId,
      name: bridge.name,
      status: 'unconfigured' as const,
      baseUrl: PROVIDER_ENDPOINTS[bridge.providerId] ?? '',
      defaultModel: bridgeDefaultModel(bridge.providerId),
      models: [],
      apiKeySet: false,
    }
  })
}
