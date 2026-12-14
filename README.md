# PachBann

Site institucional da PachBann, estúdio de sites e sistemas web em Sorocaba (SP). No ar em [pachbann.com.br](https://pachbann.com.br).

Além das páginas públicas (serviços, processo, portfólio, equipe, contato e FAQ), o site tem formulário de contato que grava o lead no banco e avisa por e-mail, e uma área com login para editar o conteúdo sem mexer no código.

## Stack

- HTML, CSS e JavaScript, com build pelo Vite
- Funções serverless em `api/` para contato, login e conteúdo
- Postgres na Neon
- Login do admin com JWT em cookie e senha em bcrypt
- E-mail de novo contato pela API da Resend
- Remotion para gerar o vídeo em loop da home
- WebGL puro para o medalhão 3D do topo (`public/hero-3d.js`)

## Rodando localmente

Precisa de Node 20+ e de um banco Postgres (o plano gratuito da Neon resolve).

```bash
npm install
cp .env.example .env
npm run dev
```

O `npm run dev` sobe só o front. Para testar junto com as rotas de `/api`, gere o build e rode o servidor Node:

```bash
npm run build
node server.js
```

### Variáveis de ambiente

| Variável | Para que serve |
| --- | --- |
| `DATABASE_URL` | conexão com o Postgres |
| `ADMIN_JWT_SECRET` | assinatura do token de sessão do admin |
| `RESEND_API_KEY` | envio do e-mail de novo contato |
| `CONTACT_TO_EMAIL` | quem recebe os contatos |
| `CONTACT_FROM_EMAIL` | remetente usado na Resend |
| `PORT` | porta do `server.js` (padrão 3000) |

Para conferir se o envio de e-mail está funcionando: `npm run resend:test`.

## Banco

O schema está em `db/schema.sql`, com três tabelas: `leads`, `site_content` e `admin_users`. O usuário admin é inserido direto no banco, com a senha já em hash bcrypt.

## Estrutura

```text
api/            funções de contato, login e conteúdo
db/             schema do Postgres
public/         imagens, robots, sitemap e scripts do topo
remotion/       composição do vídeo da home
scripts/        teste de envio pela Resend
index.html      página principal
login.html      acesso ao painel
server.js       servidor Node usado na VPS
```

## Deploy

Cada push na `main` roda o workflow `.github/workflows/deploy.yml`: ele entra na VPS por SSH, atualiza o código, gera o build e reinicia o processo no PM2. O endereço antigo da Vercel (`pach-bann.vercel.app`) redireciona para `pachbann.com.br`.

Para regerar o vídeo da home:

```bash
npm run remotion:render
```
