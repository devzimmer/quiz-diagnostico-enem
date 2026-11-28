import type { AdminQuestion, InactiveAdminQuestion } from '@quiz/shared'
import { formatDate } from '@/lib/format'

/** Nova ordem com o item `index` trocado pelo vizinho (`-1` sobe, `1` desce). */
export function moveItem<T>(list: readonly T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta
  const next = [...list]
  if (target < 0 || target >= list.length) return next
  ;[next[index], next[target]] = [next[target]!, next[index]!]
  return next
}

/** Maior peso entre as alternativas (campos vazios contam como 0). */
export function maxWeight(options: readonly { weight: number }[]): number {
  return options.reduce((max, o) => (Number.isFinite(o.weight) ? Math.max(max, o.weight) : max), 0)
}

export function inactiveReasonLabel(
  question: Pick<InactiveAdminQuestion, 'inactiveReason' | 'replacedBy' | 'deactivatedAt'>,
): string {
  const date = formatDate(question.deactivatedAt)
  if (question.inactiveReason === 'deactivated') return `Desativada em ${date}`
  const position = question.replacedBy?.position
  return position
    ? `Substituída pela versão atual da pergunta ${position} em ${date}`
    : `Substituída por uma nova versão em ${date}`
}

export const answersLabel = (count: number) =>
  count === 0 ? 'Sem respostas ainda' : count === 1 ? '1 resposta' : `${count} respostas`

type Content = Pick<AdminQuestion, 'text' | 'options'>

const sameContent = (a: Content, b: Content) =>
  a.text === b.text &&
  a.options.length === b.options.length &&
  a.options.every((o, i) => o.text === b.options[i]!.text && o.weight === b.options[i]!.weight)

/**
 * A versão substituída já é igual à versão atual da pergunta? Segue `replacedBy` até a versão
 * ativa; nesse caso restaurar não mudaria nada e o botão nem aparece.
 */
export function isSameAsCurrentVersion(
  question: InactiveAdminQuestion,
  inactive: readonly InactiveAdminQuestion[],
  active: readonly AdminQuestion[],
): boolean {
  const seen = new Set<string>()
  let nextId = question.replacedBy?.id
  while (nextId && !seen.has(nextId)) {
    seen.add(nextId)
    const current = active.find((q) => q.id === nextId)
    if (current) return sameContent(question, current)
    nextId = inactive.find((q) => q.id === nextId)?.replacedBy?.id
  }
  return false
}
