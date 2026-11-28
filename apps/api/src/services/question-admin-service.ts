import type {
  AdminQuestion,
  AdminQuizSummary,
  InactiveAdminQuestion,
  QuestionContent,
  QuestionStatus,
  UpdateQuestionResult,
} from '@quiz/shared'
import { HttpError, notFound } from '../lib/http-error'
import type { QuestionAdminRepository, QuestionState } from '../repositories/types'

type Repo = QuestionAdminRepository

async function activeQuizId(repo: Repo): Promise<string> {
  const quizId = await repo.getActiveQuizId()
  if (!quizId) throw notFound('Nenhum quiz ativo')
  return quizId
}

async function findOrFail(repo: Repo, id: string): Promise<QuestionState> {
  const state = await repo.findState(id)
  if (!state) throw notFound('Pergunta não encontrada')
  return state
}

export async function getQuizSummary(repo: Repo): Promise<AdminQuizSummary> {
  return repo.getSummary(await activeQuizId(repo))
}

export async function listQuestions(
  repo: Repo,
  status: QuestionStatus,
): Promise<AdminQuestion[] | InactiveAdminQuestion[]> {
  const quizId = await activeQuizId(repo)
  return status === 'active' ? repo.listActive(quizId) : repo.listInactive(quizId)
}

export async function createQuestion(repo: Repo, content: QuestionContent): Promise<AdminQuestion> {
  return repo.insertAtEnd(await activeQuizId(repo), content)
}

/**
 * Regra central do editor: pergunta já respondida nunca é sobrescrita. Editar cria uma nova
 * versão na mesma posição e desativa a antiga, preservando o que cada lead viu.
 */
export async function updateQuestion(
  repo: Repo,
  id: string,
  content: QuestionContent,
): Promise<UpdateQuestionResult> {
  const state = await findOrFail(repo, id)
  if (!state.isActive) {
    throw new HttpError(
      409,
      'QUESTION_INACTIVE',
      'Esta pergunta está desativada. Reative-a para editar.',
    )
  }
  // salvar sem mudanças não grava nada: não cria versão nem reinicia quem está respondendo
  const current = (await repo.listActive(state.quizId)).find((q) => q.id === id)
  if (current && sameContent(current, content)) return { question: current, versioned: false }
  if (state.answerCount > 0) {
    return { question: await repo.replaceWithNewVersion(id, content), versioned: true }
  }
  return { question: await repo.updateContent(id, content), versioned: false }
}

export async function deactivateQuestion(repo: Repo, id: string): Promise<void> {
  const state = await findOrFail(repo, id)
  if (!state.isActive) return
  if ((await repo.countActive(state.quizId)) <= 1) {
    throw new HttpError(
      422,
      'LAST_ACTIVE_QUESTION',
      'O quiz precisa de pelo menos uma pergunta ativa.',
    )
  }
  await repo.deactivate(id)
}

export async function reactivateQuestion(repo: Repo, id: string): Promise<AdminQuestion> {
  const state = await findOrFail(repo, id)
  if (state.isActive) {
    throw new HttpError(409, 'QUESTION_ALREADY_ACTIVE', 'Esta pergunta já está ativa.')
  }
  if (state.replaced) {
    throw new HttpError(
      409,
      'QUESTION_REPLACED',
      'Esta pergunta foi substituída por uma nova versão e faz parte do histórico.',
    )
  }
  return repo.reactivateAtEnd(id)
}

/**
 * Volta ao conteúdo de uma versão substituída. Não reativa a linha antiga (ficaria duplicada
 * com a versão atual): aplica o conteúdo dela como edição da versão atual, que segue a regra
 * de sempre (nova versão se já tiver respostas). O histórico dos leads não muda.
 */
export async function restoreVersion(repo: Repo, id: string): Promise<UpdateQuestionResult> {
  const state = await findOrFail(repo, id)
  if (state.isActive) {
    throw new HttpError(409, 'QUESTION_ALREADY_ACTIVE', 'Esta pergunta já está ativa.')
  }
  if (!state.replaced) {
    throw new HttpError(
      409,
      'QUESTION_INACTIVE',
      'Esta pergunta foi desativada, não substituída. Use Reativar.',
    )
  }
  const current = await repo.findCurrentVersion(id)
  if (!current?.isActive) {
    throw new HttpError(
      409,
      'QUESTION_INACTIVE',
      'A versão atual desta pergunta está desativada. Reative-a antes de restaurar.',
    )
  }
  const [content, currentContent] = await Promise.all([
    repo.getContent(id),
    repo.getContent(current.id),
  ])
  if (!content) throw notFound('Pergunta não encontrada')
  if (currentContent && sameContent(currentContent, content)) {
    throw new HttpError(
      409,
      'VERSION_ALREADY_CURRENT',
      'A versão atual já tem este texto e estas alternativas. Nada mudou.',
    )
  }
  return updateQuestion(repo, current.id, content)
}

export async function reorderQuestions(repo: Repo, ids: string[]): Promise<void> {
  const quizId = await activeQuizId(repo)
  const active = new Set(await repo.activeIds(quizId))
  const sameSet = ids.length === active.size && ids.every((id) => active.has(id))
  if (!sameSet) {
    throw new HttpError(
      422,
      'VALIDATION_ERROR',
      'A ordem deve conter exatamente as perguntas ativas.',
      {
        fieldErrors: { questionIds: ['A lista de perguntas mudou. Recarregue a página.'] },
      },
    )
  }
  await repo.setOrder(quizId, ids)
}

function sameContent(current: QuestionContent, next: QuestionContent): boolean {
  return (
    current.text === next.text &&
    current.options.length === next.options.length &&
    current.options.every(
      (o, i) => o.text === next.options[i]!.text && o.weight === next.options[i]!.weight,
    )
  )
}
