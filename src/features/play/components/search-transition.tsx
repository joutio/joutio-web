import { SearchIntro } from '@/ui'
import { useSearchTransition, type SearchedTopic } from '../lib/search-transition'

export function SearchTransitionHost() {
  const topic = useSearchTransition((state) => state.topic)
  return topic && <Transition topic={topic} />
}

function Transition({ topic }: { topic: SearchedTopic }) {
  const load = useSearchTransition((state) => state.load)
  const ready = useSearchTransition((state) => state.ready)
  const progress = useSearchTransition((state) => state.progress)
  const clear = useSearchTransition((state) => state.clear)

  return <SearchIntro topic={topic.name} category={topic.category} ready={ready} progress={progress} onHeld={load ?? undefined} onComplete={clear} />
}
