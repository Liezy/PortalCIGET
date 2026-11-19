# Portal CIGET

Fundação da versão demonstrativa do Centro de Inteligência Geográfica, Econômica e Territorial.

A variante `src/assets/marca-terra.png` usa um recorte de uma [imagem da Terra de 6 de julho de 2015](https://epic.gsfc.nasa.gov/archive/natural/2015/07/06/jpg/epic_1b_20150706181138.jpg), registrada pela câmera EPIC da NASA a bordo do satélite DSCOVR da NOAA.

As imagens da página inicial vêm do NASA Earth Observatory.

- [Serra de Caldas, GO](https://science.nasa.gov/earth/earth-observatory/a-cerrado-above-it-all-154336/) — Wanmei Liang, com dados Landsat do USGS.
- [Oeste do Pará](https://science.nasa.gov/earth/earth-observatory/from-forest-to-field-in-para-154708/) — Lauren Dauphin, com dados Landsat do USGS.
- [Cobertura da terra na Amazônia](https://science.nasa.gov/earth/earth-observatory/mapping-the-amazon-145649/) — NASA Earth Observatory, com dados Landsat.

## Desenvolvimento local

Use Node.js 22.12 ou superior e npm. Na pasta do projeto, execute:

```sh
npm install
npm run dev
```

Abra o endereço exibido pelo Vite.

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

Publique o conteúdo de `dist/` em uma hospedagem estática. O Vite gera caminhos relativos para os arquivos, o que permite instalar o portal na raiz ou em um subdiretório. Use a URL do diretório com barra final, seguida da rota, por exemplo `/portal/#/capacitacoes`. A parte após `#` é resolvida pelo navegador, dispensando regras de redirecionamento no servidor. Rotas desconhecidas exibem uma mensagem no portal e mantêm a resposta HTTP do HTML inicial.

## Estrutura

- `assets/` contém a marca local do portal.
- `components/` reúne cabeçalho e rodapé.
- `config/` centraliza identidade e navegação.
- `data/` define o conteúdo provisório das páginas.
- `pages/` contém a apresentação das rotas nesta etapa.
- `styles/` reúne o tema e os estilos globais.
- `types/` e `utils/` contêm os tipos e o roteamento.
