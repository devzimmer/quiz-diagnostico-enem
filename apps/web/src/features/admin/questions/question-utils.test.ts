import type { InactiveAdminQuestion } from '@quiz/shared'
import { describe, expect, it } from 'vitest'
import { inactiveReasonLabel, isSameAsCurrentVersion, maxWeight, moveItem } from './question-utils'

describe('moveItem', () => {
  it('troca o item com o vizinho na direção pedida', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b'])
  })

  it('nas pontas devolve a mesma ordem', () => {
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b'])
  })

  it('não altera o array original', () => {
    const list = ['a', 'b']
    moveItem(list, 0, 1)
    expect(list).toEqual(['a', 'b'])
  })
})

describe('maxWeight', () => {
  it('maior peso válido, ignorando campos vazios', () => {
    expect(maxWeight([{ weight: 3 }, { weight: 10 }, { weight: Number.NaN }])).toBe(10)
    expect(maxWeight([])).toBe(0)
  })
})

describe('inactiveReasonLabel', () => {
  const base = {
    id: 'q1',
    text: 'Pergunta',
    answerCount: 3,
    options: [],
    deactivatedAt: '2026-11-20T15:00:00.000Z',
  } satisfies Partial<InactiveAdminQuestion>

  it('substituída mostra a posição da versão atual', () => {
    expect(
      inactiveReasonLabel({
        ...base,
        inactiveReason: 'replaced',
        replacedBy: { id: 'q2', position: 6 },
      }),
    ).toBe('Substituída pela versão atual da pergunta 6 em 20/11/2026')
  })

  it('substituída por versão que também saiu do quiz', () => {
    expect(
      inactiveReasonLabel({
        ...base,
        inactiveReason: 'replaced',
        replacedBy: { id: 'q2', position: null },
      }),
    ).toBe('Substituída por uma nova versão em 20/11/2026')
  })

  it('desativada', () => {
    expect(inactiveReasonLabel({ ...base, inactiveReason: 'deactivated', replacedBy: null })).toBe(
      'Desativada em 20/11/2026',
    )
  })
})

describe('isSameAsCurrentVersion', () => {
  const opts = (weights: number[]) =>
    weights.map((weight, i) => ({ id: `o${i}`, position: i + 1, text: `Op ${i}`, weight }))
  const inactive = (id: string, next: string | null, weights = [0, 10]): InactiveAdminQuestion => ({
    id,
    text: 'Pergunta?',
    answerCount: 1,
    options: opts(weights),
    inactiveReason: next ? 'replaced' : 'deactivated',
    deactivatedAt: '2026-11-28T12:00:00.000Z',
    replacedBy: next ? { id: next, position: null } : null,
  })
  const active = (id: string, weights = [0, 10]) => ({
    id,
    position: 1,
    text: 'Pergunta?',
    answerCount: 0,
    options: opts(weights),
  })

  it('segue a cadeia de versões até a ativa e compara texto e alternativas', () => {
    const list = [inactive('v1', 'v2'), inactive('v2', 'v3', [0, 7])]
    expect(isSameAsCurrentVersion(list[0]!, list, [active('v3')])).toBe(true)
    expect(isSameAsCurrentVersion(list[1]!, list, [active('v3')])).toBe(false)
  })

  it('peso ou texto diferente → false', () => {
    const v1 = inactive('v1', 'v2')
    expect(isSameAsCurrentVersion(v1, [v1], [active('v2', [0, 9])])).toBe(false)
    expect(isSameAsCurrentVersion(v1, [v1], [{ ...active('v2'), text: 'Outra?' }])).toBe(false)
  })

  it('sem versão ativa na ponta da cadeia → false (a API explica o motivo)', () => {
    const list = [inactive('v1', 'v2'), inactive('v2', null)]
    expect(isSameAsCurrentVersion(list[0]!, list, [])).toBe(false)
  })
})
