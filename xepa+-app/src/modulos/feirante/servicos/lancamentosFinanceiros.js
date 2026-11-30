// Rendas (lucros) do feirante. Com login, ficam no banco (tb_renda); no modo demonstração, neste navegador.
import { dataEmTexto } from '@/compartilhado/servicos/datas';
import { enviarJson, excluirNaApi, requisicaoApi } from '@/compartilhado/servicos/api';
import { taxaDoPlano } from './planoFeirante.js';
import { registrarTaxaDoPedido } from './gastosFeirante.js';
import { caminhoFinanceiro, contaDoFeirante } from './financeiroApi.js';

const CHAVE_LANCAMENTOS = 'lancamentosFinanceiros';

export const ORIGENS_RENDA = [
  'Venda na feira',
  'Venda de xepa pelo Xepa+',
  'Encomenda',
  'Entrega em domicílio',
  'Venda para comércio',
  'Outros',
];

// Vendas pelo app entram sozinhas (com o pedido) e formam o saldo de saque: não podem ser lançadas à mão.
export const ORIGEM_VENDA_APP = 'Venda de xepa pelo Xepa+';
export const ORIGENS_RENDA_MANUAIS = ORIGENS_RENDA.filter((origem) => origem !== ORIGEM_VENDA_APP);

export const FILTROS_RENDA_VAZIOS = { origem: '', ordemValor: '' };

export function carregarLancamentosFinanceiros() {
  return JSON.parse(localStorage.getItem(CHAVE_LANCAMENTOS)) || [];
}

export function salvarLancamentosFinanceiros(lancamentos) {
  localStorage.setItem(CHAVE_LANCAMENTOS, JSON.stringify(lancamentos));
}

// Funções usadas pelas páginas

function rendaDaApi(renda) {
  return {
    id: renda.id,
    tipo: 'renda',
    descricao: renda.descricao,
    valor: Number(renda.valor),
    data: renda.data,
    categoria: renda.categoria,
    feira: renda.feira || '',
    pedido: renda.pedido,
  };
}

export async function listarRendas() {
  const conta = contaDoFeirante();
  if (!conta) return carregarLancamentosFinanceiros();

  const rendas = await requisicaoApi(caminhoFinanceiro(conta, '/rendas'));
  return rendas.map(rendaDaApi);
}

// Cria a renda ou, se jaExiste, atualiza a que tem o mesmo id. Devolve a renda salva.
export async function salvarRenda(lancamento, jaExiste) {
  const conta = contaDoFeirante();

  if (!conta) {
    const lancamentos = carregarLancamentosFinanceiros();
    salvarLancamentosFinanceiros(
      jaExiste
        ? lancamentos.map((item) => (item.id === lancamento.id ? lancamento : item))
        : [...lancamentos, lancamento],
    );
    return lancamento;
  }

  const corpo = {
    origem: lancamento.categoria,
    descricao: lancamento.descricao,
    valor: lancamento.valor,
    data: lancamento.data,
  };
  const salva = jaExiste
    ? await enviarJson(caminhoFinanceiro(conta, `/rendas/${lancamento.id}`), corpo, 'PUT')
    : await enviarJson(caminhoFinanceiro(conta, '/rendas'), corpo);
  return rendaDaApi(salva);
}

export async function removerRenda(id) {
  const conta = contaDoFeirante();

  if (!conta) {
    salvarLancamentosFinanceiros(carregarLancamentosFinanceiros().filter((item) => item.id !== id));
    return;
  }

  await excluirNaApi(caminhoFinanceiro(conta, `/rendas/${id}`));
}

// Chamada ao confirmar o pagamento (modo demonstração).
// A comissão do plano vai para Despesas e só o valor líquido entra nos lucros.
export function registrarVendaNoFinanceiro(pedido) {
  const lancamentos = carregarLancamentosFinanceiros();

  // Evita lançar o mesmo pedido duas vezes.
  if (lancamentos.some((item) => item.pedido === pedido.numero)) return;

  const produtos = pedido.itens.map((item) => `${item.quantidade}x ${item.nome}`).join(', ');
  const valorBruto = Number(pedido.total);
  const taxa = taxaDoPlano();
  // Arredonda para centavos para a soma bruto = líquido + taxa fechar certinho.
  const valorTaxa = Math.round(valorBruto * taxa * 100) / 100;
  const valorLiquido = Math.round((valorBruto - valorTaxa) * 100) / 100;

  registrarTaxaDoPedido(pedido, valorTaxa, Math.round(taxa * 100));

  salvarLancamentosFinanceiros([
    ...lancamentos,
    {
      id: Date.now(),
      tipo: 'renda',
      descricao: `Pedido nº ${pedido.numero} - ${produtos}`,
      valor: valorLiquido,
      valorBruto,
      taxa: valorTaxa,
      data: dataEmTexto(new Date(pedido.data)),
      categoria: 'Venda de xepa pelo Xepa+',
      feira: pedido.itens[0]?.retirada || '',
      pedido: pedido.numero,
    },
  ]);
}
