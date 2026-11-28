import type { InactiveAdminQuestion } from '@quiz/shared'
import { CircleCheck, History, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { ApiError } from '@/lib/api-client'
import { cn } from '@/lib/utils'
import { OptionChips } from './OptionChips'
import { answersLabel, inactiveReasonLabel, isSameAsCurrentVersion } from './question-utils'
import { useActiveQuestions, useReactivateQuestion, useRestoreVersion } from './useQuestions'

const conflictOr = (error: unknown, fallback: string) =>
  error instanceof ApiError && error.status === 409 ? error.message : fallback

export function InactiveQuestionList({ questions }: { questions: InactiveAdminQuestion[] }) {
  const reactivate = useReactivateQuestion()
  const restore = useRestoreVersion()
  const active = useActiveQuestions().data ?? []
  const [toRestore, setToRestore] = useState<InactiveAdminQuestion | null>(null)

  const onReactivate = (question: InactiveAdminQuestion) =>
    reactivate.mutate(question.id, {
      onSuccess: (active) =>
        toast.success(`Pergunta reativada no fim do quiz (posição ${active.position}).`),
      onError: (error) =>
        toast.error(conflictOr(error, 'Não foi possível reativar a pergunta. Tente de novo.')),
    })

  const confirmRestore = () => {
    if (!toRestore) return
    restore.mutate(toRestore.id, {
      onSuccess: ({ question, versioned }) => {
        setToRestore(null)
        toast.success(
          versioned
            ? `Versão restaurada na pergunta ${question.position}. O histórico dos leads foi preservado.`
            : `Versão restaurada na pergunta ${question.position}.`,
        )
      },
      onError: (error) => {
        setToRestore(null)
        toast.error(conflictOr(error, 'Não foi possível restaurar esta versão. Tente de novo.'))
      },
    })
  }

  return (
    <>
      <ol className="flex flex-col gap-3">
        {questions.map((question) => (
          <li
            key={question.id}
            className="flex flex-col gap-2.5 rounded-[14px] border border-painel-borda bg-[#FBFCFE] px-[18px] py-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-[1_1_320px] flex-col items-start gap-1.5">
                <span
                  className={cn(
                    'rounded-full px-[9px] py-[3px] text-xs font-semibold',
                    question.inactiveReason === 'replaced'
                      ? 'bg-marca-suave text-[#1E2F99]'
                      : 'bg-[#EEF0F4] text-[#3B4866]',
                  )}
                >
                  {inactiveReasonLabel(question)}
                </span>
                <p className="text-base font-semibold leading-snug text-[#3B4866]">
                  {question.text}
                </p>
                <p className="text-[13px] text-painel-sub">{answersLabel(question.answerCount)}</p>
              </div>
              {question.inactiveReason === 'deactivated' ? (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={reactivate.isPending && reactivate.variables === question.id}
                  onClick={() => onReactivate(question)}
                >
                  <RotateCcw aria-hidden />
                  Reativar
                </Button>
              ) : isSameAsCurrentVersion(question, questions, active) ? (
                <span className="inline-flex h-9 items-center gap-1.5 text-[13px] font-medium text-painel-sub">
                  <CircleCheck aria-hidden className="size-4" />
                  Igual à versão atual
                </span>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => setToRestore(question)}>
                  <History aria-hidden />
                  Restaurar esta versão
                </Button>
              )}
            </div>
            <OptionChips options={question.options} />
          </li>
        ))}
      </ol>

      <ConfirmDialog
        open={toRestore !== null}
        onOpenChange={(open) => !open && setToRestore(null)}
        title="Restaurar esta versão?"
        description={
          <>
            A pergunta volta a ter este texto e estas alternativas, na posição da versão atual. Se a
            versão atual já tiver respostas, ela vira histórico: nada é apagado e cada lead continua
            ligado ao que respondeu.
          </>
        }
        confirmLabel="Restaurar"
        pending={restore.isPending}
        onConfirm={confirmRestore}
      />
    </>
  )
}
