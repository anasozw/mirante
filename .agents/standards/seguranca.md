# Segurança

- **Chaves e tokens só em `.env.local`** (nunca no código, nunca em commit, nunca em log). O `.env.local` está no `.gitignore`. Variáveis novas vão para `.env.example`, **vazias**.
- **Chave secreta (`SUPABASE_SERVICE_ROLE_KEY`) só nos coletores** (`coletores/comum/supabase.ts`) e, se um dia precisar, em código só do servidor. Nunca no navegador: nada com prefixo `NEXT_PUBLIC_`, nada importado por componente `"use client"`.
- No navegador e nas telas, só a chave anônima (`NEXT_PUBLIC_SUPABASE_ANON_KEY`), que **só lê** (RLS: leitura pública, escrita só `service_role`). `src/lib/supabase.ts` tem só clientes de leitura.
- Tabela nova: RLS ligado, política de leitura pública, `revoke insert, update, delete, truncate` de `anon` e `authenticated`, `grant all` para `service_role` (como em `0001_inicial.sql` e `0002_rodada2.sql`).
- Tokens de fontes (`BRAPI_TOKEN`, `COINGECKO_API_KEY`) vão no cabeçalho, não na URL, quando a fonte aceitar: URL aparece em log de erro.
- Não imprima o conteúdo do `.env.local` para conferir; mostre só quais variáveis estão preenchidas.
- Dados vindos de fora (RSS, APIs) são texto não confiável: nunca `dangerouslySetInnerHTML` com eles; links externos com `rel="noopener noreferrer"`.
- Migrations são aplicadas no Supabase pela Ana (os agentes não têm acesso de administrador ao banco).
