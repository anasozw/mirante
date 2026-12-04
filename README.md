# Bullio

Site de dados de mercado e preço-teto de ações: cotações que piscam em tempo real, panorama cripto, preço-teto (Bazin e Graham), comparador e notícias que movem o mercado.

Plano: [`PLANO.md`](PLANO.md) · regras para agentes: [`CLAUDE.md`](CLAUDE.md) · tarefas: [`tarefas/`](tarefas) · layout: [`referencia/prototipo.html`](referencia/prototipo.html) · marca: [`public/marca/`](public/marca).

> Nada aqui é recomendação de investimento.

## Requisitos

- Node.js 22 ou mais novo (testado com 26)
- Um projeto no [Supabase](https://supabase.com) (opcional: sem ele o site roda com dados de exemplo)

## Rodar o site

```bash
npm install
cp .env.example .env.local   # preencha se tiver Supabase; vazio = dados de exemplo
npm run dev                  # http://localhost:3000
```

Para abrir no celular, na mesma rede Wi-Fi, use o IP do computador (ex.: `http://192.168.15.170:3000`). O `next.config.ts` libera os IPs `192.168.*.*` em `allowedDevOrigins`; sem isso, o Next em modo dev bloqueia os scripts vindos de outra origem e a página abre sem nenhum botão funcionar. Se a sua rede usa outra faixa (ex.: `10.0.*.*`), acrescente lá. Depois de mudar o `next.config.ts`, reinicie o `npm run dev`.

| Script | O que faz |
|---|---|
| `npm run dev` | site em modo desenvolvimento |
| `npm run build` | build de produção (precisa passar antes de dizer que terminou) |
| `npm run lint` | ESLint |
| `npm test` | testes (Vitest) do site e dos coletores |

## Banco (Supabase)

1. Crie um projeto novo no Supabase.
2. Rode `supabase/migrations/0001_inicial.sql` (SQL Editor, ou `supabase db push` com a CLI ligada ao projeto). Cria as tabelas, RLS (leitura pública, escrita só com a chave de serviço) e liga o Realtime em `cotacoes` e `noticias`.
3. Rode `supabase/seed.sql` para cadastrar os ativos. Pode rodar de novo quando a lista mudar.
4. Em `.env.local`, preencha `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e, para os coletores, `SUPABASE_SERVICE_ROLE_KEY`.

## Coletores

Scripts em `coletores/` que buscam dados nas fontes e gravam no Supabase. Têm `package.json` próprio (para rodar num servidor separado depois).

```bash
npm --prefix coletores install
npm run coletor:mercado        # ou: cripto, fundamentos, noticias
npm run coletores              # todos juntos
```

Cada coletor tem a entrada em `coletores/<nome>/index.ts`. Eles leem o `.env.local` da raiz.

Peças comuns em `coletores/comum/`:

- `supabaseServico()`: cliente com a chave de serviço
- `logar(origem, mensagem, extra?, nivel?)`, `logarAviso`, `logarErro`
- `comRetry(fn, opcoes)`: tenta de novo com espera crescente; respeita Retry-After (429)
- `buscarJson(url)` / `buscarTexto(url)`: `fetch` com tempo limite que lança `ErroHttp`
- `emLoop(fn, ms)`: roda para sempre sem sobrepor rodadas; erro vai para o log e o loop segue
- `aoEncerrar(...paradas)`: Ctrl+C / SIGTERM

Exemplo:

```ts
import { aoEncerrar, comRetry, buscarJson, emLoop, logar, supabaseServico } from "../comum";

const parar = emLoop(async () => {
  const dados = await comRetry(() => buscarJson<Resposta>(url), { origem: "cripto" });
  await supabaseServico().from("cotacoes").upsert(linhas);
  logar("cripto", `${linhas.length} cotações gravadas`);
}, 60_000, { nome: "cripto" });

aoEncerrar(parar);
```

## Onde fica cada coisa

| Caminho | O quê |
|---|---|
| `src/types/banco.ts` | tipos de cada tabela (`Ativo`, `Cotacao`, `Fundamentos`…) e o `Database` do cliente Supabase |
| `src/types/rotulos.ts` | títulos dos grupos, cartões do Panorama, rótulos de impacto |
| `src/lib/supabase.ts` | `supabaseNavegador()` (com Realtime) e `supabaseServidor()`, ambos só leitura |
| `src/lib/formato.ts` | `brl`, `usd`, `num`, `pct`, `compacto`, `hora`, `dataBr`, `haQuanto` |
| `src/dados-exemplo/` | dados do protótipo no formato das tabelas e `usarExemplo()` |
| `src/components/ui/` | `Bloco`, `Chip`, `Segmentado`, `Variacao`, `Tabela`, `Selo`, `Barra`, `AvisoExemplo`, `AoVivo`, `Cabecalho`, `Logo`; `MenuLateral` (menu fixo ≥ 900px, recolhível para 72px; gaveta abaixo) |
| `src/components/ui/preferencias.ts` | chaves do localStorage (tema, menu recolhido) e o script que as aplica antes da pintura |
| `public/fonts/` | `bullio-digitos.woff2`: os dígitos tabulares da Schibsted usados pela `.num` (gerada por `scripts/fonte-digitos.py`; licença OFL ao lado) |
| `src/app/globals.css` | cores (claro/escuro), classes `pisca-sobe`/`pisca-cai`, `num`, `miolo` (container único: largura máxima + padding lateral) e `faixa` (só espaço vertical) |
| `src/app/manifest.ts` | manifest do app (ícones de `public/marca/`) |
| `public/marca/` | logo (claro, escuro, com fundo), ícones e favicons |

Cores no Tailwind:

- Base: `bg-fundo`, `text-tinta`, `text-mudo`, `border-linha`, `border-linha-fina`, `bg-cartao`, `bg-trilho`, `bg-suave`
- Marca (destaques): `bg-marca` + `text-sobre-marca` (preto/dourado no claro, dourado/preto no escuro), `bg-dourado`, `text-preto`, `text-dourado-texto` (dourado legível como texto em fundo claro)
- Preço (só alta e queda): `text-sobe`, `text-cai`, `pisca-sobe`, `pisca-cai`
- Realce suave (cartão em destaque, veredito do simulador, fundo do Comparar, aviso de exemplo): `bg-realce` + `text-sobre-realce` (dourado bem claro `#fbf3d9` com texto escuro no claro; cinza `#1a1a1a` com texto claro no escuro). O rosa do protótipo não é usado.

## Observações sobre o Next.js 16

O projeto usa **Cache Components** (`cacheComponents: true`). Na prática:

- `params` e `searchParams` são Promises; quem lê precisa estar dentro de `<Suspense>` (veja `src/app/acao/[ticker]/page.tsx`).
- Dados que mudam (Supabase, `Date.now()`) em Server Components também precisam de `<Suspense>` ou de `"use cache"`.
- A documentação da versão instalada está em `node_modules/next/dist/docs/`.
