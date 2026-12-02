import { useTaskGraph } from '../context/TaskGraphContext'

export function useGraphTasks() {
  const { tasks, loaded, graphAvailable } = useTaskGraph()

  return {
    tasks,
    fromGraph: graphAvailable && loaded && tasks.length > 0,
  }
}
