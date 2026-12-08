import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Calendar,
} from 'lucide-react';
import { getInscritos, getTurmas, getComunidades, getCatequistas, subscribeStorage } from '../services/storage';
import {
  gerarListaPresencaPDF,
  gerarRelatorioAniversariantesPDF,
  AniversarianteItem
} from '../services/pdfGenerator';
import { exportarInscritosExcel, exportarAniversariantesExcel } from '../services/excelGenerator';
import { MODALIDADE_NAMES } from '../types';
import { formatarNomeTurma } from '../services/config';

export const RelatoriosManager: React.FC = () => {
  const [inscritos, setInscritos] = useState(getInscritos());
  const [turmas, setTurmas] = useState(getTurmas());
  const [comunidades, setComunidades] = useState(getComunidades());
  const [catequistas, setCatequistas] = useState(getCatequistas());

  const [mesAniversario, setMesAniversario] = useState('01');
  const [turmaSelecionadaId, setTurmaSelecionadaId] = useState(turmas[0]?.id || '');

  useEffect(() => {
    const unsub = subscribeStorage(() => {
      setInscritos(getInscritos());
      setTurmas(getTurmas());
      setComunidades(getComunidades());
      setCatequistas(getCatequistas());
    });
    return () => unsub();
  }, []);

  const NORM_MESES: Record<string, string> = {
    '01': 'Janeiro', '02': 'Fevereiro', '03': 'Março', '04': 'Abril',
    '05': 'Maio', '06': 'Junho', '07': 'Julho', '08': 'Agosto',
    '09': 'Setembro', '10': 'Outubro', '11': 'Novembro', '12': 'Dezembro'
  };

  const obterListaAniversariantes = (): AniversarianteItem[] => {
    const listaAniversariantes: AniversarianteItem[] = [];

    // Helper para identificar gênero pelo primeiro nome para Função/Tipo (Catequizando / Catequizanda)
    const identificarTipoCatequizando = (nome: string) => {
      const primeiroNome = nome.trim().split(' ')[0].toLowerCase();
      if (primeiroNome.endsWith('a') && !['lucas', 'jonas', 'elias', 'matias', 'dimas'].includes(primeiroNome)) {
        return 'Catequizanda';
      }
      return 'Catequizando';
    };

    // 1. Catequizandos (Inscritos ativos - excluindo desistências)
    inscritos.forEach(i => {
      if (!i.dataNascimento) return;
      if (i.status === 'Desistência' || i.status === 'Cancelada') return;

      const m = i.dataNascimento.split('-')[1];
      if (m === mesAniversario) {
        const turmaObj = turmas.find(t => t.id === i.turmaId);
        listaAniversariantes.push({
          tipo: identificarTipoCatequizando(i.nome),
          nome: i.nome,
          dataNascimento: i.dataNascimento,
          turma: turmaObj ? formatarNomeTurma(turmaObj.nome) : 'Não definida'
        });
      }
    });

    // 2. Catequistas
    catequistas.forEach(c => {
      if (!c.dataNascimento) return;
      const m = c.dataNascimento.split('-')[1];
      if (m === mesAniversario) {
        const turmasDoCat = turmas.filter(t => {
          const ids = [t.catequistaId, t.catequistaSecundarioId, t.catequista3Id, t.catequista4Id, ...(t.catequistasIds || [])];
          return ids.includes(c.id) || (c.turmasAtribuidas && c.turmasAtribuidas.includes(t.id));
        });
        const turmaTexto = turmasDoCat.length > 0 ? turmasDoCat.map(t => formatarNomeTurma(t.nome)).join(', ') : 'Geral';

        listaAniversariantes.push({
          tipo: 'Catequista',
          nome: c.nome,
          dataNascimento: c.dataNascimento,
          turma: turmaTexto
        });
      }
    });

    return listaAniversariantes;
  };

  const handleGerarAniversariantes = () => {
    const lista = obterListaAniversariantes();
    gerarRelatorioAniversariantesPDF(lista, NORM_MESES[mesAniversario] || 'Mês');
  };

  const handleExportarAniversariantesExcel = () => {
    const lista = obterListaAniversariantes();
    exportarAniversariantesExcel(lista, NORM_MESES[mesAniversario] || 'Mês');
  };

  const handleGerarPresenca = () => {
    const t = turmas.find(x => x.id === turmaSelecionadaId);
    if (!t) return;
    const alunos = inscritos.filter(i => i.turmaId === t.id && i.status !== 'Desistência' && i.status !== 'Cancelada');
    gerarListaPresencaPDF(t, alunos);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-[#E5E1DA]">
        <span className="text-xs font-bold uppercase tracking-wider text-[#8C7851] bg-[#F3F1ED] px-2.5 py-1 rounded-md border border-[#E5E1DA]">
          Central de Relatórios & Impressão
        </span>
        <h2 className="text-2xl font-black text-[#2D2A26] mt-1">Emissão de Listas e Planilhas</h2>
        <p className="text-xs text-[#5D574F]">
          Gere diários oficiais em PDF ou exporte planilhas completas em Excel para acompanhamento da catequese.
        </p>
      </div>

      {/* Grid de Cards de Relatórios */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">

        {/* Relatório 1: Diário de Presença por Turma */}
        <div className="bg-[#FAF9F7] p-6 rounded-2xl shadow-sm border border-[#E5E1DA] space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 bg-[#F3F1ED] text-[#8C7851] rounded-xl flex items-center justify-center">
              <Printer className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-[#2D2A26] text-sm">Diário / Lista de Presença da Turma</h3>
            <p className="text-xs text-[#5D574F]">
              Gera a folha oficial de presença para os encontros semanais da turma com caixas para visto e chamada.
            </p>
            <div className="pt-2">
              <select
                value={turmaSelecionadaId}
                onChange={(e) => setTurmaSelecionadaId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5E1DA] rounded-xl bg-white focus:outline-none focus:border-[#8C7851]"
              >
                {turmas.map(t => (
                  <option key={t.id} value={t.id}>{formatarNomeTurma(t.nome)}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={handleGerarPresenca}
            className="w-full py-2.5 bg-[#8C7851] hover:bg-[#7A6946] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer transition-all"
          >
            <Printer className="w-4 h-4" />
            Gerar Diário PDF (A4 Paisagem)
          </button>
        </div>

        {/* Relatório 2: Aniversariantes do Mês */}
        <div className="bg-[#FAF9F7] p-6 rounded-2xl shadow-sm border border-[#E5E1DA] space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 bg-[#F3F1ED] text-[#8C7851] rounded-xl flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-[#2D2A26] text-sm">Aniversariantes do Mês</h3>
            <p className="text-xs text-[#5D574F]">
              Lista dos catequizandos que fazem aniversário no mês selecionado para celebrações comunitárias.
            </p>
            <div className="pt-2">
              <select
                value={mesAniversario}
                onChange={(e) => setMesAniversario(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E5E1DA] rounded-xl bg-white focus:outline-none focus:border-[#8C7851]"
              >
                {Object.keys(NORM_MESES).map(key => (
                  <option key={key} value={key}>{NORM_MESES[key]}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <button
              onClick={handleGerarAniversariantes}
              className="w-full py-2 bg-[#8C7851] hover:bg-[#7A6946] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer transition-all"
            >
              <Printer className="w-4 h-4" />
              Gerar Relatório PDF
            </button>
            <button
              onClick={handleExportarAniversariantesExcel}
              className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer transition-all"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Baixar Planilha Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* Relatório 3: Exportação Geral Excel */}
        <div className="bg-[#FAF9F7] p-6 rounded-2xl shadow-sm border border-[#E5E1DA] space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="w-10 h-10 bg-emerald-100 text-emerald-800 rounded-xl flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-[#2D2A26] text-sm">Banco de Dados Geral (Excel .xlsx)</h3>
            <p className="text-xs text-[#5D574F]">
              Exporta todas as fichas de inscrições, sacramentos e dados dos responsáveis para planilha Excel formatada.
            </p>
          </div>

          <button
            onClick={() => exportarInscritosExcel(inscritos, 'Inscritos_Catequese_IVC.xlsx', turmas)}
            className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer transition-all"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Baixar Planilha Excel Completa
          </button>
        </div>

      </div>
    </div>
  );
};

