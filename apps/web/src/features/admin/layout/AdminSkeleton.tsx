import { Logo } from '@/components/Logo'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * Esqueleto do painel enquanto o código do admin baixa ou a sessão é conferida. Fica fora do
 * chunk do admin (é o fallback do roteador), por isso só usa peças leves.
 */
export function AdminShellSkeleton() {
  return (
    <div
      className="min-h-dvh bg-painel-fundo font-admin"
      role="status"
      aria-label="Carregando painel"
    >
      <header className="border-b border-painel-borda bg-white">
        <div className="mx-auto flex min-h-16 max-w-[1280px] items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6">
          <Logo className="h-7 sm:h-8" />
          <div className="flex gap-1">
            <Skeleton className="h-9 w-16" />
            <Skeleton className="h-9 w-24" />
          </div>
          <Skeleton className="ml-auto h-9 w-9 sm:w-20" />
        </div>
      </header>
      <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 pb-12 pt-8 sm:px-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[100px] rounded-[14px] bg-white" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-[14px] bg-white" />
      </div>
    </div>
  )
}

export function LoginSkeleton() {
  return (
    <div
      className="flex min-h-dvh items-center justify-center bg-painel-fundo px-4 py-12"
      role="status"
      aria-label="Carregando"
    >
      <div className="flex w-full max-w-[420px] flex-col items-center gap-6">
        <Logo className="h-10" />
        <Skeleton className="h-[340px] w-full rounded-2xl bg-white" />
      </div>
    </div>
  )
}

/** Fallback do primeiro carregamento de /admin/*: login ou painel, conforme a URL. */
export function AdminRouteFallback() {
  return window.location.pathname.startsWith('/admin/login') ? (
    <LoginSkeleton />
  ) : (
    <AdminShellSkeleton />
  )
}
