/**
 * Resumos escritos à mão, em português simples, para `cripto_detalhes.descricao`.
 * Chave: id da CoinGecko (estável; o símbolo pode mudar ou se repetir).
 *
 * Sem uma API de tradução configurada, só as moedas daqui ganham descrição: o texto em
 * inglês da CoinGecko não é gravado. De 3 a 5 frases, explicando o que a moeda é e para que
 * serve, sem opinião sobre comprar ou vender.
 */
export const DESCRICOES: Readonly<Record<string, string>> = {
  bitcoin:
    "O bitcoin foi a primeira criptomoeda, lançada em 2009 por uma pessoa ou grupo com o pseudônimo Satoshi Nakamoto. " +
    "Funciona sem banco central: computadores do mundo todo (os mineradores) registram as transações num livro público, a blockchain. " +
    "A oferta máxima é de 21 milhões de unidades, e a criação de novas moedas cai pela metade a cada quatro anos, mais ou menos (o halving). " +
    "Hoje é usado sobretudo como reserva de valor e é a maior cripto em valor de mercado.",
  ethereum:
    "O Ethereum é uma blockchain lançada em 2015 onde rodam contratos inteligentes: programas que executam acordos sozinhos, sem intermediário. " +
    "Boa parte das finanças descentralizadas (DeFi), das stablecoins e dos tokens funciona em cima dele. " +
    "O ether (ETH) é a moeda usada para pagar as taxas da rede. " +
    "Desde 2022 a rede é validada por quem deixa ETH em garantia (prova de participação), e não mais por mineração.",
  tether:
    "O tether (USDT) é uma stablecoin: uma cripto feita para valer sempre 1 dólar. " +
    "A empresa Tether diz manter reservas em dólares, títulos do Tesouro americano e outros ativos para cada unidade emitida. " +
    "É a stablecoin mais usada do mundo, principalmente para negociar outras criptos e para mandar dólares de um país a outro. " +
    "O preço pode se afastar de 1 dólar em momentos de estresse, e o risco depende da confiança nas reservas da empresa.",
  "usd-coin":
    "O USDC é uma stablecoin emitida pela empresa americana Circle, feita para valer sempre 1 dólar. " +
    "Cada unidade é lastreada por dinheiro em caixa e títulos curtos do governo americano, com relatórios publicados todo mês. " +
    "É muito usado em aplicativos de finanças descentralizadas e em pagamentos. " +
    "Como toda stablecoin, depende da empresa emissora e dos bancos onde ficam as reservas.",
  binancecoin:
    "O BNB é a moeda da BNB Chain, a blockchain criada pela corretora Binance. " +
    "Serve para pagar taxas na rede e dá desconto nas taxas de negociação da corretora. " +
    "Parte das moedas é queimada (destruída) de tempos em tempos, o que reduz a oferta total. " +
    "Por ser ligado a uma empresa, o BNB é mais centralizado que outras criptos grandes.",
  ripple:
    "O XRP é a moeda da XRP Ledger, uma rede criada em 2012 para mandar dinheiro entre países de forma rápida e barata. " +
    "As transações são confirmadas em poucos segundos por um grupo de validadores, sem mineração. " +
    "A empresa Ripple usa o XRP em serviços de pagamento para bancos e outras instituições. " +
    "Todas as 100 bilhões de unidades foram criadas no início, e uma parte segue guardada pela Ripple.",
  solana:
    "A Solana é uma blockchain lançada em 2020 com foco em velocidade e taxas baixas. " +
    "Ela processa milhares de transações por segundo, por isso é muito usada por aplicativos, jogos e tokens novos. " +
    "O SOL é a moeda usada para pagar as taxas e para validar a rede (prova de participação). " +
    "A rede já teve algumas paradas no passado, que foram ficando mais raras.",
  tron:
    "A TRON é uma blockchain criada em 2017 pelo empresário chinês Justin Sun. " +
    "Ficou conhecida por taxas baixas e virou uma das principais redes para transferir a stablecoin USDT. " +
    "O TRX é a moeda usada para pagar as taxas e votar nos validadores da rede. " +
    "A rede é validada por um grupo pequeno de representantes eleitos, o que a deixa mais centralizada.",
  hyperliquid:
    "A Hyperliquid é uma corretora descentralizada de contratos futuros de cripto, que roda na sua própria blockchain. " +
    "Ela foi feita para ter a rapidez de uma corretora tradicional, mas com as operações registradas na blockchain. " +
    "O HYPE é a moeda da rede: paga taxas, serve para validar a rede e dá voto em decisões do projeto. " +
    "É um projeto novo, lançado em 2024, e o preço costuma oscilar bastante.",
  dogecoin:
    "O dogecoin foi criado em 2013 como uma brincadeira com um meme de cachorro da raça shiba inu. " +
    "Mesmo assim, ganhou uma comunidade grande e virou uma das maiores criptos do mundo. " +
    "A rede é parecida com a do bitcoin, mas os blocos saem mais rápido e não há oferta máxima: todo ano são criadas novas moedas. " +
    "O preço costuma se mexer muito com redes sociais e comentários de pessoas famosas.",
  cardano:
    "A Cardano é uma blockchain de contratos inteligentes lançada em 2017, criada por um dos fundadores do Ethereum. " +
    "O projeto se destaca por desenvolver as mudanças a partir de pesquisas acadêmicas revisadas por outros cientistas. " +
    "O ADA é a moeda usada para pagar taxas e para validar a rede (prova de participação). " +
    "A oferta máxima é de 45 bilhões de unidades.",
  chainlink:
    "A Chainlink é uma rede de oráculos: ela leva informações do mundo real, como preços de ações e moedas, para dentro das blockchains. " +
    "Contratos inteligentes não conseguem ver nada fora da blockchain sozinhos, e a Chainlink resolve isso. " +
    "Boa parte dos aplicativos de finanças descentralizadas usa os preços fornecidos por ela. " +
    "O LINK é a moeda usada para pagar quem fornece esses dados.",
};

/** Resumo em português de uma moeda (pelo id da CoinGecko), ou `null` se ninguém escreveu. */
export function descricaoEmPortugues(idCoinGecko: string): string | null {
  return Object.hasOwn(DESCRICOES, idCoinGecko) ? DESCRICOES[idCoinGecko] : null;
}
