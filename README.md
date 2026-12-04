# Portal CITI

Fundação da versão demonstrativa do Centro de Inteligência Territorial e Inovação.

A variante `src/assets/marca-terra.png` usa um recorte de uma [imagem da Terra de 6 de julho de 2015](https://epic.gsfc.nasa.gov/archive/natural/2015/07/06/jpg/epic_1b_20150706181138.jpg), registrada pela câmera EPIC da NASA a bordo do satélite DSCOVR da NOAA.

## Créditos das imagens do Tocantins

- [Palmas e Lago do Lajeado](https://commons.wikimedia.org/wiki/File:AMAZONIA_1_WFI_20210727_036_017_Palmas.jpg) — INPE/OBT/DPI, satélite Amazônia-1, 27 de julho de 2021. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). A imagem recebe enquadramento e tratamento de cor na abertura.
- [Norte da Ilha do Bananal](https://commons.wikimedia.org/wiki/File:Bananal-Island-North-End-Landsat-25-07-1992.png) — Landsat 5, 25 de julho de 1992, domínio público.
- [Veredas do Jalapão](https://commons.wikimedia.org/wiki/File:Jalap%C3%A3o_-_Tocantins_-_Brasil.jpg) — fotografia de Marcelo85photo, com ajuste de enquadramento na exibição. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## Desenvolvimento local

Use Node.js 22.12 ou superior e npm. Configure primeiro o banco conforme a seção Supabase. Depois, na pasta do projeto, execute:

```sh
npm install
npm run dev
```

Abra o endereço exibido pelo Vite.

## Supabase

### Banco e conteúdo inicial

1. Crie um projeto no [painel do Supabase](https://supabase.com/dashboard) ou escolha o projeto destinado ao portal. Mantenha a Data API ativa para o schema `public`.
2. Na raiz deste repositório, autentique a CLI, vincule o projeto e aplique as migrations e o seed:

   ```sh
   npx supabase login
   npx supabase link --project-ref SEU_PROJECT_REF
   npx supabase db push --include-seed
   ```

   O identificador do projeto está nas configurações do Supabase. As migrations criam `pages`, `page_blocks`, `page_items`, `profiles` e o bucket `portal-public`. O [seed inicial](supabase/seed.sql) inclui três páginas, quatro blocos e oito recursos. Ele preserva registros cujos IDs já existem. Execute-o para a carga inicial.

   Como alternativa à CLI, execute os arquivos de `supabase/migrations/` em ordem crescente e depois `supabase/seed.sql` no SQL Editor de um projeto novo. O SQL Editor não registra essas migrations no histórico da CLI. Prefira manter um único método de aplicação.

3. Para uma instância local com Docker em execução, use `npx supabase start` e `npx supabase db reset` **apenas no ambiente local**. O reset recria o banco local e carrega o seed.

### Frontend

Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` com a URL do projeto e `VITE_SUPABASE_PUBLISHABLE_KEY` com a chave **Publishable** da área **Settings → API Keys**. Use uma chave com prefixo `sb_publishable_`. Para a instância local, consulte `npx supabase status`. Reinicie o Vite depois de editar o arquivo.

Na Vercel, cadastre as mesmas duas variáveis nas configurações do projeto para os ambientes que devem acessar esse banco. Faça um novo deploy para incorporá-las ao build. As variáveis `VITE_` são incorporadas ao frontend. Guarde chaves secretas, `service_role` e senhas de banco fora dessas variáveis e do repositório.

A página Início permanece no código e usa os registros publicados para preencher menus, links e destaques. Em caso de falha na consulta, o portal exibe uma opção de nova tentativa.

### Perfis e arquivos

Para criar e autorizar o primeiro administrador no projeto já configurado:

1. No painel do Supabase, abra **Authentication → Users** e use **Add user → Create new user**. Informe o e-mail e a senha inicial da pessoa autorizada e confirme o e-mail da conta, se a opção estiver disponível. Se a conta já existir e o e-mail estiver confirmado, use esse usuário.
2. Copie o valor **User UID** da conta. Abra **SQL Editor → New query** e execute o SQL abaixo, substituindo o marcador pelo UUID copiado.

```sql
insert into public.profiles (id, role)
values ('UUID_DO_USUARIO_AUTORIZADO'::uuid, 'admin')
on conflict (id) do update set role = excluded.role;
```

3. Abra `/admin` no portal local ou publicado e entre com a conta autorizada.

O painel contém Visão geral, Páginas, Biblioteca de mídias e Configurações. A visão geral consulta as contagens e atualizações no Supabase. A sessão é persistida pelo SDK, e o portal verifica o usuário no Auth e o perfil em `profiles`.

Em `/admin/paginas`, administradores podem criar, editar, publicar, despublicar, excluir e reordenar páginas. A página Início é fixa e aparece primeiro. Para reordenar, limpe a busca e os filtros e arraste a página pela alça ou use os botões de subir e descer. A exclusão também remove os blocos e recursos vinculados no banco. Arquivos do Storage continuam no bucket.

Use **Conteúdo** na linha de uma página para gerenciar seus registros. Capacitações, projetos e outros catálogos podem receber cursos e recursos. Páginas editoriais podem receber textos com tópicos opcionais, definições e links para outras páginas. Ajuste a ordem e o status em cada registro. Para aparecer no portal, tanto a página quanto o registro devem estar publicados.

Se o banco já estiver configurado, abra o **SQL Editor** e execute somente o conteúdo de [20261126000300_reorder_pages.sql](supabase/migrations/20261126000300_reorder_pages.sql). A migration adiciona a função de ordenação transacional, que exige perfil administrador e usa as políticas RLS existentes. Após publicar o frontend atualizado, teste a ordenação em `/admin/paginas`. A navegação pública é consultada no Supabase a cada carregamento e também atualizada em outras abas do mesmo navegador após uma alteração no painel.

Para revogar o acesso, atualize o perfil para `viewer` ou remova o registro. A atribuição de perfil fica restrita a operações privilegiadas de banco. Usuários autenticados comuns têm as mesmas permissões públicas de leitura e só podem consultar o próprio perfil, quando existir. Caso o portal use Auth exclusivamente para administradores, desative novos cadastros nas configurações de Authentication do Supabase.

Em **Administração → Biblioteca de mídias**, selecione uma imagem e clique em **Enviar imagem**. Os uploads ficam em `portal-public/imagens/`, disponíveis na galeria. Use **Copiar referência** para preencher o campo de imagem de páginas ou recursos.

Use `portal-public` apenas para arquivos destinados à divulgação. Qualquer pessoa com a URL direta pode abrir um arquivo desse bucket, inclusive se a página que o referenciava for despublicada. A listagem pela API, uploads, alterações e exclusões exigem um perfil administrador. O bucket aceita imagens e PDF de até 20 MiB. Em registros do CMS, indique arquivos do bucket no campo `image.src` com um caminho como `storage:cursos/capa.webp`. O seed referencia as imagens já empacotadas no portal por `asset:palmas`, `asset:bananal` e `asset:jalapao`.

## Teste na rede local

Informe o IPv4 privado do computador que vai hospedar o portal. Por exemplo:

```sh
npm run dev:lan -- --host 192.168.0.233
```

Substitua o IP pelo endereço da sua rede e compartilhe
`http://192.168.0.233:5173/` com quem estiver conectado à mesma rede. O mesmo
endereço pode ser aberto no computador que hospeda o portal. Encerre com `Ctrl+C`.

Se a conexão funcionar no computador que hospeda o portal, mas falhar em outro
dispositivo, confira se a rede permite comunicação entre os dispositivos e se o
firewall permite conexões de entrada ao Node.js na rede privada.

## Verificação e hospedagem estática

```sh
npm run typecheck
npm run build
npm run preview
```

Na Vercel, publique o projeto com o preset Vite. O arquivo `vercel.json` serve o HTML inicial para endereços como `/capacitacoes` e permite abrir ou recarregar essas páginas diretamente. Em outra hospedagem estática, publique `dist/` na raiz do domínio e configure o fallback para `/index.html`. Endereços antigos com `/#/` são convertidos pelo navegador. Rotas desconhecidas exibem uma mensagem no portal e mantêm a resposta HTTP do HTML inicial.

## Estrutura

- `assets/` contém a marca local do portal.
- `components/` reúne cabeçalho e rodapé.
- `config/` centraliza identidade e navegação.
- `data/` define o conteúdo provisório das páginas.
- `pages/` contém a apresentação das rotas nesta etapa.
- `styles/` reúne o tema e os estilos globais.
- `types/` e `utils/` contêm os tipos e o roteamento.
