import { useEffect, useState } from 'react'
import { cn } from '../lib/cn'
import { Button, type ButtonProps } from '../atoms/button'

export type CountdownButtonProps = Omit<ButtonProps, 'meta'> & {
  /** Temps laissé pour appuyer, en ms : à la fin, l'action annoncée par l'écran part. Compté depuis le montage. */
  countdown: number
}

/** Bouton qui dit combien de temps il reste pour l'utiliser : les secondes, et un fond qui se vide. */
export function CountdownButton({ countdown, loading, className, children, ...props }: CountdownButtonProps) {
  const [seconds, setSeconds] = useState(() => Math.ceil(countdown / 1000))

  // `loading` suspend le temps ; l'action échouée, il repart entier, comme le fond qui se remonte.
  useEffect(() => {
    if (loading) return
    setSeconds(Math.ceil(countdown / 1000))
    const end = Date.now() + countdown
    const timer = setInterval(() => setSeconds(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 100)
    return () => clearInterval(timer)
  }, [countdown, loading])

  return (
    <Button {...props} loading={loading} meta={`${seconds} s`} className={cn('relative isolate overflow-hidden', className)}>
      {/* Appui fait (`loading`) : le temps ne court plus, le fond disparaît. */}
      {!loading && <span aria-hidden className="jo-countdown absolute inset-0 -z-10 bg-current opacity-15" style={{ animationDuration: `${countdown}ms` }} />}
      {children}
    </Button>
  )
}
