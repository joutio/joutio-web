const BLINK_MS = 1000

/** Demande à pouvoir prévenir le joueur quand l'onglet est caché ; sans effet s'il a déjà répondu. */
export function allowAttention() {
  if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission()
}

/** Le titre de l'onglet alterne avec `text` jusqu'au retour du joueur. */
function blinkTitle(text: string) {
  const title = document.title
  const timer = window.setInterval(() => {
    document.title = document.title === title ? text : title
  }, BLINK_MS)
  document.title = text
  const stop = () => {
    if (document.hidden) return
    window.clearInterval(timer)
    document.title = title
    document.removeEventListener('visibilitychange', stop)
  }
  document.addEventListener('visibilitychange', stop)
}

/** Rappelle le joueur sur l'onglet caché : son titre clignote et, s'il l'a permis, le navigateur affiche une notification. */
export function callBack({ id, text, onOpen }: { id: string; text: string; onOpen: () => void }) {
  blinkTitle(text)
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const notification = new Notification('Joutio', { body: text, tag: id, icon: '/brand/favicon.svg' })
  notification.onclick = () => {
    window.focus()
    notification.close()
    onOpen()
  }
}
