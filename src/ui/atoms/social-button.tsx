import { cn } from '../lib/cn'
import { Button, type ButtonIcon, type ButtonProps } from './button'
import { useT } from '@/lib/i18n'

/** Logo officiel d'un fournisseur (`public/brand/provider/`) : ni recoloré ni redessiné. */
const mark = (file: string): ButtonIcon =>
  function ProviderMark({ size }) {
    return <img src={`/brand/provider/${file}`} alt="" width={size} height={size} />
  }

const PROVIDERS = {
  google: { icon: mark('google.svg'), label: 'ds.google' as const },
  facebook: { icon: mark('facebook.svg'), label: 'ds.facebook' as const },
}

export type SocialButtonProps = Pick<ButtonProps, 'onClick' | 'disabled' | 'loading' | 'className'> & {
  provider: keyof typeof PROVIDERS
}

export function SocialButton({ provider, className, ...props }: SocialButtonProps) {
  const t = useT()
  const { icon, label } = PROVIDERS[provider]
  return (
    <Button
      variant="gray"
      tone="neutral"
      full
      icon={icon}
      className={cn('gap-2.5', className)}
      {...props}
    >
      {t(label)}
    </Button>
  )
}
