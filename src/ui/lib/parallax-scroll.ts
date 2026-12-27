import { createContext, useContext } from 'react'

/** Ramène le scroll au point où le bloc `sticky` d'un `ParallaxScreen` se colle, s'il est dépassé. */
export const ParallaxScrollContext = createContext<(() => void) | null>(null)

export const useParallaxScrollReset = () => useContext(ParallaxScrollContext)
