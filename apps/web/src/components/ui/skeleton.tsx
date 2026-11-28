import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

export const Skeleton = ({ className, style }: { className?: string; style?: CSSProperties }) => (
  <span
    aria-hidden
    style={style}
    className={cn('block animate-pulse rounded-lg bg-[#E6EEF9]', className)}
  />
)
