import { useMemo } from 'react'
import { useRuntime } from '../context/RuntimeContext'
import { registryProvidersToUi } from '../runtime/providerProjections'

export function useRuntimeProviders() {
  const { providerHealth, pingProvider, pingAllProviders } = useRuntime()

  const providers = useMemo(
    () => registryProvidersToUi(providerHealth),
    [providerHealth],
  )

  return { providers, pingProvider, pingAllProviders }
}
