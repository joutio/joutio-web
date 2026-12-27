import { useEffect, useState } from 'react'
import { SearchIntro } from '@/ui'
import { useSearchTransition, type SearchedTopic } from '../lib/search-transition'

export function SearchTransitionHost() {
  const topic = useSearchTransition((state) => state.topic)
  return topic && <Transition topic={topic} />
}

function Transition({ topic }: { topic: SearchedTopic }) {
  const arrival = useSearchTransition((state) => state.arrival)
  const ready = useSearchTransition((state) => state.ready)
  const clear = useSearchTransition((state) => state.clear)
  const [covered, setCovered] = useState(false)

  useEffect(() => {
    if (covered) arrival?.()
  }, [covered, arrival])

  // Retour du navigateur pendant la transition : la page attendue ne viendra pas.
  const reveal = useSearchTransition((state) => state.reveal)
  useEffect(() => {
    window.addEventListener('popstate', reveal)
    return () => window.removeEventListener('popstate', reveal)
  }, [reveal])

  return <SearchIntro topic={topic.name} category={topic.category} ready={ready} onCovered={() => setCovered(true)} onComplete={clear} />
}
