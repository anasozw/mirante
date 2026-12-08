import type {
  Cotacao,
  Dividendo,
  Fundamentos,
  Indicador,
  Noticia,
  PartesResiliencia,
  PontoDiario,
  PontoHistorico,
  RegiaoNoticia,
} from "@/types/banco";
import { CARTOES_PANORAMA } from "@/types/rotulos";
import { aleatorio, semente, serieDiaria, variacaoNaSerie } from "./diario";

/**
 * Dados de exemplo, os mesmos do protótipo (`referencia/prototipo.html`).
 * Tudo que vier daqui precisa aparecer na tela marcado como exemplo
 * (use o componente `AvisoExemplo` de `@/components/ui`).
 */

/** Momento de referência dos dados de exemplo. */
export const REFERENCIA_EXEMPLO = new Date("2026-12-04T18:00:00Z");
const REF = REFERENCIA_EXEMPLO.toISOString();

// [id, preço, variação do dia em %]
const PRECOS: [string, number, number][] = [
  // Índices · Américas
  ["IBOV", 128450.3, 0.8],
  ["IFIX", 3301.2, -0.2],
  ["SMLL", 105.6, -0.1],
  ["IBXL", 21480.5, 0.6],
  ["SPX", 6120.4, -0.3],
  ["IXIC", 20110.8, -0.5],
  ["DJI", 44820.1, 0.1],
  ["VIX", 15.2, 3.9],
  ["RUT", 2725.3, -0.7],
  ["GSPTSE", 35298.1, 0.2],
  // Europa
  ["FTSE", 8320.6, 0.1],
  ["DAX", 20150.2, 0.3],
  ["CAC40", 7380.4, -0.2],
  ["STOXX50E", 4920.7, 0.1],
  ["IBEX", 11900.3, -0.4],
  ["SMI", 11650.9, -0.3],
  // Ásia e Oceania
  ["N225", 39400.5, 1.6],
  ["HSI", 19800.2, -0.6],
  ["SSEC", 3360.1, -0.1],
  ["KOSPI", 2480.3, 1.2],
  ["NIFTY50", 24300.6, -0.1],
  ["ASX200", 8420.4, 0.3],
  ["SZSE", 10768.2, -0.4],
  ["BSESN", 84539.0, -0.1],
  ["DXY", 104.98, 0.13],
  // Moedas
  ["USDBRL", 5.4231, 0.2],
  ["EURBRL", 5.7104, 0.1],
  ["GBPBRL", 6.8812, -0.1],
  ["EURUSD", 1.0536, -0.1],
  ["USDJPY", 150.21, 0.3],
  // Commodities
  ["BRENT", 74.1, -1.1],
  ["WTI", 70.42, -1.3],
  ["OURO", 2650.3, 0.4],
  ["PRATA", 30.82, 0.9],
  ["MINERIO", 103.5, -0.7],
  ["SOJA", 9.95, 0.2],
  // ETFs
  ["BOVA11", 124.8, 0.8],
  ["IVVB11", 335.2, -0.1],
  ["SMAL11", 105.6, -0.1],
  ["HASH11", 62.4, 2.1],
  ["GOLD11", 14.32, 0.4],
  // Ações (variação do dia inventada; o protótipo não mostra)
  ["BBAS3", 24.1, 0.6],
  ["PETR4", 36.5, -0.4],
  ["VALE3", 58.2, 1.2],
  ["ITUB4", 37.8, 0.3],
  ["TAEE11", 35.4, -0.2],
  ["BBSE3", 38.9, 0.5],
  ["CMIG4", 11.2, -0.8],
  ["WIZC3", 7.1, 1.9],
  ["ITSA4", 10.6, 0.1],
  ["CXSE3", 15.3, -0.3],
  ["BBDC4", 14.66, 0.7],
  ["MGLU3", 9.4, -2.6],
];

// [id, preço US$, 24h %, 7d %, valor de mercado em US$ bilhões]
const CRIPTO: [string, number, number, number, number][] = [
  ["BTC", 96300, 2.4, 5.1, 1905],
  ["ETH", 3610, 1.1, -2.3, 435],
  ["XRP", 2.35, 5.8, 22.4, 134],
  ["SOL", 228, -3.2, -6.1, 109],
  ["BNB", 690, 0.6, 3.2, 99],
  ["DOGE", 0.41, 3.4, -4.4, 60],
  ["ADA", 1.05, -1.9, 8.8, 37],
  ["AVAX", 48.2, -4.6, -9.1, 20],
  ["LINK", 24.5, 2.0, 14.2, 15],
  ["TON", 6.2, -2.5, -1.1, 15],
  ["DOT", 9.1, -0.8, 4.6, 14],
  ["LTC", 128, 0.9, -3.5, 10],
];

// [id, dpa_12m, lpa, vpa, anos_dividendos, volatilidade_1a]
const FUND: [string, number, number, number, number, number][] = [
  ["BBAS3", 2.2, 5.1, 31.0, 10, 28],
  ["PETR4", 4.3, 6.2, 31.5, 7, 34],
  ["VALE3", 4.8, 7.1, 45.0, 9, 30],
  ["ITUB4", 2.6, 4.2, 21.0, 10, 22],
  ["TAEE11", 3.4, 3.6, 21.5, 10, 16],
  ["BBSE3", 3.6, 4.3, 7.0, 10, 18],
  ["CMIG4", 1.05, 1.6, 9.4, 10, 25],
  ["WIZC3", 0.62, 0.95, 5.2, 8, 38],
  ["ITSA4", 0.75, 1.4, 8.1, 10, 20],
  ["CXSE3", 1.1, 1.3, 4.1, 4, 22],
  ["BBDC4", 1.15, 1.95, 16.4, 10, 27],
  ["MGLU3", 0, 0.1, 13.2, 2, 58],
];

/** Ativos com fechamentos diários de exemplo: os cartões do Panorama, as ações e as 5 maiores criptos. */
export const IDS_HISTORICO_DIARIO_EXEMPLO: readonly string[] = [
  ...new Set([
    ...CARTOES_PANORAMA,
    ...FUND.map(([id]) => id),
    ...[...CRIPTO].sort((a, b) => b[4] - a[4]).slice(0, 5).map(([id]) => id),
  ]),
];

/** Último dia dos fechamentos de exemplo (o dia de `REFERENCIA_EXEMPLO`). */
export const FIM_DIARIO_EXEMPLO = REF.slice(0, 10);

const IDS_CRIPTO = new Set(CRIPTO.map(([id]) => id));
const IDS_ACOES = new Set(FUND.map(([id]) => id));
const MOEDAS = new Set(["USDBRL", "EURBRL", "GBPBRL", "EURUSD", "USDJPY", "DXY"]);

/** Desvio diário típico de cada ativo, para as séries inventadas. */
function volDiaria(id: string): number {
  if (IDS_CRIPTO.has(id)) return id === "BTC" ? 0.028 : 0.04;
  if (MOEDAS.has(id)) return 0.005;
  if (IDS_ACOES.has(id)) return 0.018;
  return 0.01;
}

const PRECO_ATUAL = new Map<string, number>([
  ...PRECOS.map(([id, preco]): [string, number] => [id, preco]),
  ...CRIPTO.map(([id, preco]): [string, number] => [id, preco]),
]);

const series = new Map<string, PontoDiario[]>();

function serieDe(id: string): PontoDiario[] {
  let serie = series.get(id);
  if (!serie) {
    const preco = PRECO_ATUAL.get(id);
    serie =
      preco === undefined
        ? []
        : serieDiaria(id, { preco, vol: volDiaria(id), todoDia: IDS_CRIPTO.has(id), fim: FIM_DIARIO_EXEMPLO });
    series.set(id, serie);
  }
  return serie;
}

/** Variação de 30 dias e de 1 ano: da série, quando o ativo tem série; senão, inventada. */
function variacoesLongas(id: string): { var_30d: number; var_1a: number } {
  if (IDS_HISTORICO_DIARIO_EXEMPLO.includes(id)) {
    const serie = serieDe(id);
    return { var_30d: variacaoNaSerie(serie, 30) ?? 0, var_1a: variacaoNaSerie(serie, 365) ?? 0 };
  }
  const r = aleatorio(semente(`longo-${id}`));
  const v = volDiaria(id);
  return {
    var_30d: Number(((r() - 0.45) * v * 100 * 6).toFixed(2)),
    var_1a: Number(((r() - 0.4) * v * 100 * 20).toFixed(2)),
  };
}

export const cotacoesExemplo: Cotacao[] = [
  ...PRECOS.map(([ativo_id, preco, var_dia]) => ({
    ativo_id,
    preco,
    var_dia,
    var_7d: null,
    valor_mercado: null,
    var_1h: null,
    ...variacoesLongas(ativo_id),
    // volume só para ações e ETFs (R$ negociados no dia)
    volume_24h: /\d{1,2}$/.test(ativo_id) ? Math.round((aleatorio(semente(`vol-${ativo_id}`))() * 1.8 + 0.2) * 1e9) : null,
    atualizado_em: REF,
  })),
  ...CRIPTO.map(([ativo_id, preco, var_dia, var_7d, bi]) => ({
    ativo_id,
    preco,
    var_dia,
    var_7d,
    valor_mercado: bi * 1e9,
    var_1h: Number(((aleatorio(semente(`1h-${ativo_id}`))() - 0.5) * 1.6).toFixed(2)),
    ...variacoesLongas(ativo_id),
    volume_24h: Math.round(bi * 1e9 * (0.02 + aleatorio(semente(`vol-${ativo_id}`))() * 0.06)),
    atualizado_em: REF,
  })),
];

/**
 * Pontos das últimas 24 h (um por hora, 24 pontos) para o mini gráfico,
 * com a mesma curva do protótipo. O último ponto é o preço atual.
 */
export function historicoExemplo(agora: Date = REFERENCIA_EXEMPLO): PontoHistorico[] {
  const fim = agora.getTime();
  return cotacoesExemplo.flatMap(({ ativo_id, preco, var_dia }) => {
    const c = var_dia ?? 0;
    const abertura = preco / (1 + c / 100);
    return Array.from({ length: 24 }, (_, i) => ({
      ativo_id,
      ts: new Date(fim - (23 - i) * 3_600_000).toISOString(),
      preco:
        i === 23
          ? preco
          : abertura * (1 + Math.sin(i * 1.7 + preco) * 0.004 + ((c / 100) * i) / 23),
    }));
  });
}

// Campos da rodada 2 (página da ação e Resiliência a crises), em bilhões de R$ onde é dinheiro.
// [id, ROE %, payout %, lucro 12m, patrimônio, dívida líquida, EBITDA 12m, liquidez corrente, cobertura de juros, anos com lucro]
const FUND2: [string, number, number, number, number, number, number, number, number, number][] = [
  ["BBAS3", 16.5, 43, 37.9, 190, 0, 0, 0, 0, 10],
  ["PETR4", 19.7, 69, 80.2, 408, 270, 230, 0.9, 6.5, 8],
  ["VALE3", 15.8, 68, 33.4, 211, 58, 75, 1.2, 9.8, 9],
  ["ITUB4", 21.4, 62, 41.4, 205, 0, 0, 0, 0, 10],
  ["TAEE11", 19.1, 94, 1.24, 7.4, 9.9, 2.6, 1.6, 2.8, 10],
  ["BBSE3", 85.0, 84, 8.6, 10.1, -1.5, 0, 1.4, 0, 10],
  ["CMIG4", 17.0, 66, 4.6, 27.0, 9.4, 8.9, 1.3, 4.1, 10],
  ["WIZC3", 18.3, 65, 0.15, 0.82, 0.4, 0.31, 1.1, 2.2, 8],
  ["ITSA4", 18.5, 54, 13.8, 74.5, 2.9, 0, 3.2, 12.0, 10],
  ["CXSE3", 31.5, 85, 3.9, 12.4, -2.1, 0, 1.5, 0, 4],
  ["BBDC4", 12.2, 59, 20.6, 168, 0, 0, 0, 0, 10],
  ["MGLU3", 0.7, 0, 0.07, 11.2, 4.5, 2.6, 1.4, 0.9, 5],
];

/** Nota de Resiliência inventada, com as partes (bancos e seguradoras sem dívida/liquidez: `null`). */
function resilienciaExemplo(id: string, anosLucro: number, anosDiv: number, liquidez: number, cobertura: number) {
  const r = aleatorio(semente(`res-${id}`));
  const financeira = liquidez === 0;
  const partes: PartesResiliencia = {
    endividamento: financeira ? null : Math.round(40 + r() * 55),
    cobertura_juros: financeira || cobertura === 0 ? null : Math.min(100, Math.round(cobertura * 9)),
    liquidez: financeira ? null : Math.min(100, Math.round(liquidez * 45)),
    estabilidade_lucro: anosLucro * 10,
    dividendo_estresse: anosDiv * 10,
  };
  const valores = Object.values(partes).filter((v): v is number => v !== null);
  const nota = Math.round(valores.reduce((a, b) => a + b, 0) / valores.length);
  return { resiliencia: nota, resiliencia_partes: partes };
}

const BI = 1e9;

export const fundamentosExemplo: Fundamentos[] = FUND.map(
  ([ativo_id, dpa_12m, lpa, vpa, anos_dividendos, volatilidade_1a]) => {
    const [, roe, payout, lucro, pl, divida, ebitda, liqCorrente, cobertura, anosLucro] = FUND2.find(
      ([id]) => id === ativo_id,
    )!;
    const preco = PRECO_ATUAL.get(ativo_id) ?? 0;
    // ações em circulação pelo LPA: lucro ÷ LPA
    const acoes = lpa > 0 ? (lucro * BI) / lpa : 0;
    return {
      ativo_id,
      dpa_12m,
      lpa,
      vpa,
      anos_dividendos,
      volatilidade_1a,
      roe,
      payout,
      lucro_liquido: lucro * BI,
      patrimonio_liquido: pl * BI,
      valor_mercado: Math.round(acoes * preco),
      liquidez_media_2m: Math.round((aleatorio(semente(`liq-${ativo_id}`))() * 1.5 + 0.05) * BI),
      divida_liquida: liqCorrente === 0 ? null : divida * BI,
      ebitda: ebitda === 0 ? null : ebitda * BI,
      liquidez_corrente: liqCorrente === 0 ? null : liqCorrente,
      cobertura_juros: cobertura === 0 ? null : cobertura,
      anos_lucro: anosLucro,
      ...resilienciaExemplo(ativo_id, anosLucro, anos_dividendos, liqCorrente, cobertura),
      atualizado_em: REF,
    };
  },
);

/**
 * Proventos trimestrais (mar, jun, set, dez) dos últimos até 5 anos.
 * Os 4 últimos (dez/2025 a set/2026) somam exatamente o `dpa_12m` de cada ação;
 * os anos anteriores são um pouco menores.
 */
export const dividendosExemplo: Dividendo[] = FUND.flatMap(([ativo_id, dpa, , , anos]) => {
  if (dpa <= 0) return [];
  const trimestres = Math.min(anos, 5) * 4;
  const base = Math.round((dpa / 4) * 10000) / 10000;
  const lista: Dividendo[] = [];
  // trimestre 0 = set/2026, 1 = jun/2026, 2 = mar/2026, 3 = dez/2025, ...
  for (let t = 0; t < trimestres; t++) {
    const mesesAtras = t * 3;
    const ano = 2026 - Math.floor((12 - 9 + mesesAtras) / 12);
    const mes = ((9 - 1 - mesesAtras) % 12 + 12) % 12 + 1;
    const anosAtras = Math.floor(t / 4);
    let valor = base * (1 - 0.06 * anosAtras);
    if (t === 3) valor = dpa - base * 3; // fecha o dpa_12m certinho
    lista.push({
      ativo_id,
      data_com: `${ano}-${String(mes).padStart(2, "0")}-15`,
      valor: Math.round(valor * 10000) / 10000,
      tipo: t % 2 === 0 ? "dividendo" : "jcp",
    });
  }
  return lista;
});

export const indicadoresExemplo: Indicador[] = [
  { chave: "selic", valor: 15, rotulo: "Selic meta (% a.a.)", atualizado_em: REF },
  { chave: "medo_ganancia", valor: 38, rotulo: "Medo", atualizado_em: REF },
  { chave: "dominancia_btc", valor: 57.8, rotulo: "Dominância do Bitcoin (%)", atualizado_em: REF },
];

// [minutos atrás, título, impacto, tema, ativos]
const NOTICIAS: [number, string, Noticia["impacto"], string, string[]][] = [
  // Cripto: as 5 manchetes do protótipo (seção "Por que o cripto está assim")
  [9, "Bitcoin volta a subir após dados de emprego mais fracos nos EUA (exemplo)", "alto", "cripto", ["BTC", "ETH"]],
  [22, "XRP dispara com expectativa de aprovação de fundo negociado em bolsa (exemplo)", "medio", "cripto", ["XRP"]],
  [41, "Solana e Avalanche caem após falha temporária em rede de outra blockchain (exemplo)", "medio", "cripto", ["SOL", "AVAX"]],
  [75, "Grandes investidores voltam a comprar ether, mostram dados de carteiras (exemplo)", "baixo", "cripto", ["ETH"]],
  [130, "Índice de medo e ganância segue em “medo” mesmo com alta do bitcoin (exemplo)", "baixo", "cripto", ["BTC"]],
  // Outros temas
  [12, "Copom mantém a Selic e sinaliza cautela com a inflação (exemplo)", "alto", "juros", ["IBOV", "USDBRL", "ITUB4", "BBAS3"]],
  [35, "Petróleo cai mais de 1% com estoques maiores nos EUA (exemplo)", "medio", "commodities", ["BRENT", "WTI", "PETR4"]],
  [58, "Dólar sobe frente ao real com cenário fiscal no radar (exemplo)", "alto", "cambio", ["USDBRL", "DXY"]],
  [95, "Vale anuncia produção de minério acima do esperado no trimestre (exemplo)", "medio", "empresas", ["VALE3", "MINERIO"]],
  [210, "Fed indica que pode cortar juros no próximo ano (exemplo)", "alto", "juros", ["SPX", "IXIC", "DXY"]],
  [330, "Taesa aprova pagamento de dividendos intermediários (exemplo)", "medio", "empresas", ["TAEE11"]],
  [480, "Ouro fica estável à espera de dados de emprego (exemplo)", "baixo", "commodities", ["OURO"]],
  [720, "Varejo tem vendas fracas em novembro, aponta pesquisa (exemplo)", "baixo", "empresas", ["MGLU3"]],
];

/** Campos da rodada 2 por título (início do título → extras). O resto: Brasil, em português, sem outras fontes. */
const EXTRAS_NOTICIA: [string, Partial<Pick<Noticia, "outras_fontes" | "regiao" | "idioma" | "titulo_original">>][] = [
  [
    "Copom mantém",
    {
      outras_fontes: [
        { fonte: "Exemplo 2", url: "https://exemplo.invalid/outra-fonte-1" },
        { fonte: "Exemplo 3", url: "https://exemplo.invalid/outra-fonte-2" },
      ],
    },
  ],
  ["Bitcoin volta", { regiao: ["eua", "mundo"], outras_fontes: [{ fonte: "Exemplo 2", url: "https://exemplo.invalid/outra-fonte-3" }] }],
  ["XRP dispara", { regiao: ["eua"] }],
  ["Solana e Avalanche", { regiao: ["mundo"] }],
  ["Grandes investidores", { regiao: ["mundo"] }],
  ["Índice de medo", { regiao: ["mundo"] }],
  ["Petróleo cai", { regiao: ["eua", "mundo"] }],
  [
    "Fed indica",
    {
      regiao: ["eua"],
      idioma: "en",
      titulo_original: "Fed signals it may cut rates next year (example)",
    },
  ],
  ["Ouro fica", { regiao: ["mundo"] }],
];

/** Notícias das últimas 24 h, da mais nova para a mais antiga. */
export function noticiasExemplo(agora: Date = REFERENCIA_EXEMPLO): Noticia[] {
  const ordenadas = [...NOTICIAS].sort((a, b) => a[0] - b[0]);
  return ordenadas.map(([min, titulo, impacto, tema, ativos], i) => {
    const extras = EXTRAS_NOTICIA.find(([inicio]) => titulo.startsWith(inicio))?.[1] ?? {};
    return {
      id: i + 1,
      titulo,
      url: `https://exemplo.invalid/noticia-${i + 1}`,
      fonte: "Exemplo",
      publicada_em: new Date(agora.getTime() - min * 60_000).toISOString(),
      impacto,
      tema,
      ativos,
      outras_fontes: [],
      regiao: ["brasil"] satisfies RegiaoNoticia[],
      idioma: "pt",
      titulo_original: null,
      ...extras,
    };
  });
}

/**
 * Fechamentos diários de exemplo (2 anos) de um ativo, do mais antigo ao mais novo,
 * terminando no preço de `cotacoesExemplo`. Ativo fora de `IDS_HISTORICO_DIARIO_EXEMPLO`: `[]`.
 */
export function historicoDiarioExemplo(ativo_id: string): PontoDiario[] {
  return IDS_HISTORICO_DIARIO_EXEMPLO.includes(ativo_id) ? serieDe(ativo_id) : [];
}
