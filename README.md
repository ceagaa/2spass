# 2sPass

**Versão 1.3.5**

O 2sPass é um cofre para guardar senhas e organizar seus acessos. Você pode criar grupos,
salvar mais de uma credencial por item e encontrar tudo pela busca.

Suas informações são criptografadas no seu dispositivo antes de serem salvas. O servidor
guarda apenas os dados cifrados — nunca a senha mestra.

## O que você pode fazer

- Organizar senhas em grupos e subgrupos.
- Gerar senhas fortes, copiá-las e limpá-las da área de transferência automaticamente.
- Usar o cofre offline e sincronizar as alterações quando voltar à internet.
- Escolher quando o cofre bloqueia por inatividade ou bloqueá-lo na hora.
- Ativar o Windows Hello em um dispositivo e navegador compatíveis. A senha mestra continua
  sendo a alternativa para desbloquear.
- Escolher entre tema claro e escuro e instalar o app como PWA.

## Começar

Você precisa do Node.js e do npm. Na pasta do projeto, rode:

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal (normalmente `http://localhost:5173`).

### Testar sem Supabase

Sem configurar o Supabase, o app inicia em modo local. As contas e os cofres ficam neste
navegador e não são sincronizados com outros dispositivos.

### Usar com Supabase

1. Crie um projeto no Supabase.
2. Execute [`supabase/schema.sql`](./supabase/schema.sql) no SQL Editor do projeto.
3. Crie `.env.local` na raiz com os dados do seu projeto:

   ```dotenv
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_ANON_KEY=SUA-CHAVE-PUBLICA
   ```

Para gerar uma versão de produção, rode `npm run build`. O resultado fica na pasta `dist/`.
O projeto também pode ser publicado no Cloudflare Workers com `npx wrangler deploy`.

## Segurança e recuperação

- Escolha uma senha mestra forte e guarde-a em um lugar seguro. Ela não pode ser recuperada
  pelo app.
- O Windows Hello usa a confirmação do dispositivo (biometria ou PIN); o app não recebe
  nem guarda sua impressão digital ou imagem facial. É uma opção local e requer HTTPS
  (ou `localhost`) e suporte do navegador e do autenticador.
- A cópia offline do cofre também fica criptografada neste navegador.

## Comandos úteis

```bash
npm run dev       # iniciar para desenvolvimento
npm run typecheck # conferir os tipos
npm run build     # validar e gerar a versão de produção
npm run preview   # testar a versão de produção localmente
```

O 2sPass é feito com React, TypeScript, Vite e Supabase.
