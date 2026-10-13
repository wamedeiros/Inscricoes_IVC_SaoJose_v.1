import { Turma, Catequista } from '../types';

export interface CatequistaVinculo {
  id: string;
  nome: string;
}

/**
 * Extrai a lista de até 4 catequistas vinculados a uma turma,
 * garantindo compatibilidade total com os campos legados (1º e 2º) e novos (3º e 4º / arrays).
 * Remove duplicatas preservando a ordem.
 */
export function extrairCatequistasDaTurma(turma?: Partial<Turma> | null): CatequistaVinculo[] {
  if (!turma) return [];
  const list: CatequistaVinculo[] = [];
  const seenIds = new Set<string>();

  const add = (id?: string, nome?: string) => {
    if (!id || seenIds.has(id)) return;
    seenIds.add(id);
    list.push({
      id,
      nome: (nome && nome.trim()) ? nome.trim() : 'Catequista'
    });
  };

  // Se houver lista de IDs e Nomes explícita
  if (Array.isArray(turma.catequistasIds) && turma.catequistasIds.length > 0) {
    turma.catequistasIds.forEach((id, idx) => {
      const nome = turma.catequistasNomes?.[idx];
      add(id, nome);
    });
  }

  // Verifica campos posicionais individuais (1 a 4)
  if (turma.catequistaId) {
    add(turma.catequistaId, turma.catequistaNome);
  }
  if (turma.catequistaSecundarioId) {
    add(turma.catequistaSecundarioId, turma.catequistaSecundarioNome);
  }
  if (turma.catequista3Id) {
    add(turma.catequista3Id, turma.catequista3Nome);
  }
  if (turma.catequista4Id) {
    add(turma.catequista4Id, turma.catequista4Nome);
  }

  return list.slice(0, 4);
}

/**
 * Mapeia até 4 catequistas vinculados para os campos do objeto Turma,
 * preenchendo tanto os campos legados quanto os novos para compatibilidade retroativa absoluta.
 */
export function sincronizarVinculosTurma(vinculos: CatequistaVinculo[]): Partial<Turma> {
  const unicos: CatequistaVinculo[] = [];
  const seenIds = new Set<string>();

  for (const v of vinculos) {
    if (v.id && !seenIds.has(v.id)) {
      seenIds.add(v.id);
      unicos.push(v);
      if (unicos.length === 4) break;
    }
  }

  const c1 = unicos[0];
  const c2 = unicos[1];
  const c3 = unicos[2];
  const c4 = unicos[3];

  return {
    catequistaId: c1?.id || undefined,
    catequistaNome: c1?.nome || 'A definir',
    catequistaSecundarioId: c2?.id || undefined,
    catequistaSecundarioNome: c2?.nome || undefined,
    catequista3Id: c3?.id || undefined,
    catequista3Nome: c3?.nome || undefined,
    catequista4Id: c4?.id || undefined,
    catequista4Nome: c4?.nome || undefined,
    catequistasIds: unicos.map(u => u.id),
    catequistasNomes: unicos.map(u => u.nome)
  };
}

/**
 * Formata os nomes de todos os catequistas vinculados para exibição textual limpa.
 * Exemplo: "Cynara Pádua • Wallison Angelim"
 */
export function formatarNomesCatequistasDaTurma(turma?: Partial<Turma> | null, fallback = 'A definir'): string {
  if (!turma) return fallback;
  const cats = extrairCatequistasDaTurma(turma);
  if (cats.length === 0) {
    return turma.catequistaNome && turma.catequistaNome !== 'A definir'
      ? turma.catequistaNome
      : fallback;
  }
  return cats.map(c => c.nome).join(' • ');
}
