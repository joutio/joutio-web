import { CameraIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useT } from '@/lib/i18n'
import { Avatar } from '../atoms/avatar'

export type ProfileCoverProps = {
  name: string
  /** Avatar. */
  src?: string
  banner?: string
  /** Envoi en cours : la bannière ne se touche plus. */
  busy?: boolean
  onAvatar: () => void
  onBanner: () => void
  /** `Menu` de la bannière, ouvert sous sa pastille. */
  menu?: ReactNode
}

/** En-tête d'Éditer le profil : la bannière et l'avatar centré à cheval dessus, comme sur le Profil. Chacun se touche en entier. */
export function ProfileCover({ name, src, banner, busy = false, onAvatar, onBanner, menu }: ProfileCoverProps) {
  const t = useT()
  return (
    <div className="relative pb-11">
      <button type="button" aria-label={t(banner ? 'editProfile.changeBanner' : 'editProfile.addBanner')} disabled={busy} onClick={onBanner} className="jo-transition jo-focus-inset relative block h-40 w-full cursor-pointer bg-jo-raised jo-pressed:opacity-80">
        {banner && <img src={banner} alt="" className="size-full object-cover" />}
        <span aria-hidden className="absolute top-3 right-3 grid size-11 place-items-center rounded-jo-full bg-jo-media-scrim text-jo-on-media">
          <CameraIcon size={22} />
        </span>
      </button>
      {/* La taille du Profil, à moitié sur la bannière ; le filet le détache de l'image. */}
      <button type="button" aria-label={t('editProfile.editAvatar')} onClick={onAvatar} className="jo-transition jo-focus absolute bottom-0 left-1/2 -translate-x-1/2 cursor-pointer rounded-jo-full ring-4 ring-jo-bg jo-pressed:opacity-80">
        <Avatar name={name} src={src} size="xxl" decorative className="block" />
        <span aria-hidden className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-jo-full bg-jo-raised text-jo-text ring-2 ring-jo-bg">
          <CameraIcon size={18} />
        </span>
      </button>
      {menu && <div className="absolute top-16 right-3 z-10">{menu}</div>}
    </div>
  )
}
