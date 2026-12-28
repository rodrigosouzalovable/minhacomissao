import { gerarJogo, podeGerarPara, type Modalidade, type Resultado } from '../_shared/loterias-motor.ts';

export function novoPalpite(modalidade: Modalidade, atual: Resultado, historico: Resultado[], random: () => number, agora: Date) {
  if (modalidade === 'federal' || modalidade === 'loteca') throw new Error('Esta modalidade ainda não permite gerar palpites.');
  if (atual.modalidade !== modalidade || !podeGerarPara(atual, agora)) throw new Error('Próximo concurso indisponível ou prazo de geração encerrado. Atualize os resultados.');
  if (!historico.length) throw new Error('Histórico indisponível para esta modalidade.');
  const jogo = gerarJogo(modalidade, 'aleatorio', historico, random);
  if (!jogo) throw new Error('Não foi possível gerar um jogo válido.');
  return { modalidade, concurso: atual.proximo_concurso!, data_alvo: atual.proxima_data!, estrategia: 'solicitado', dezenas: jogo.dezenas, extras: jogo.extras, base_ate: atual.concurso, amostra: historico.length };
}

export function deveAvisarPremio(premio: number | null, avisoEm: string | null) {
  return premio !== null && premio > 0 && !avisoEm;
}