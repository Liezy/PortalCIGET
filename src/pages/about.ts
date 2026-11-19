import { site } from '../config/site';
import { territoryImages } from '../data/home';
import '../styles/about.css';

export function renderAbout(main: HTMLElement): void {
  document.title = `Sobre | ${site.name}`;
  const image = territoryImages.para;

  main.innerHTML = `
    <div class="home about">
      <section class="about-opening" aria-labelledby="about-title">
        <div class="shell">
          <nav class="catalog-crumb" aria-label="Localização">
            <ol><li><a href="#/">Início</a></li><li aria-current="page">Sobre</li></ol>
          </nav>
          <div class="about-intro">
            <div>
              <p class="home-kicker">Proposta institucional</p>
              <h1 id="about-title">Sobre o Portal CIGET</h1>
              <p class="home-lead">${site.fullName}</p>
              <p>O CIGET propõe reunir, em um ponto de acesso, capacitações e recursos para quem precisa interpretar mapas, dados econômicos e informações sobre o território.</p>
            </div>
            <figure>
              <img src="${image.src}" alt="${image.alt}" fetchpriority="high">
              <figcaption>Oeste do Pará, visto por satélite · NASA Earth Observatory / Landsat</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section class="shell home-section about-purpose" aria-labelledby="about-purpose-title">
        <div>
          <h2 id="about-purpose-title">Para que existe o portal?</h2>
          <p class="home-lead">Uma mesma região pode ser analisada pelo uso da terra, pela atividade econômica ou pela distribuição de serviços. Relacionar essas informações ajuda a entender diferenças entre lugares e mudanças ao longo do tempo.</p>
        </div>
        <ul class="about-list">
          <li>Organizar cursos, projetos e ferramentas por tema para facilitar a consulta.</li>
          <li>Aproximar o aprendizado em geotecnologias da aplicação prática em mapas, painéis e análises.</li>
          <li>Orientar o acesso às plataformas de origem à medida que os recursos estiverem disponíveis.</li>
        </ul>
      </section>

      <section class="about-principles" aria-labelledby="about-principles-title">
        <div class="shell home-section">
          <h2 id="about-principles-title">Missão e visão propostas</h2>
          <dl class="about-definition">
            <div><dt>Missão</dt><dd>Facilitar o acesso à formação e aos recursos que ajudam a interpretar informações geográficas, econômicas e territoriais.</dd></div>
            <div><dt>Visão</dt><dd>Consolidar o portal como ponto de consulta para quem estuda ou trabalha com análise territorial.</dd></div>
          </dl>
        </div>
      </section>

      <section class="shell home-section about-purpose" aria-labelledby="about-areas-title">
        <div>
          <h2 id="about-areas-title">Áreas de atuação</h2>
          <p class="home-lead">As capacitações apresentam métodos de análise. Os projetos e soluções mostram como esses métodos podem ser aplicados a problemas do território.</p>
        </div>
        <dl class="about-definition about-areas">
          <div><dt>Inteligência territorial</dt><dd>Relacionar dados de localização, uso da terra e atividade econômica.</dd></div>
          <div><dt>Análise e visualização de dados</dt><dd>Interpretar indicadores e comunicar padrões com tabelas, gráficos e mapas.</dd></div>
          <div><dt>Capacitação</dt><dd>Propor percursos de formação em geoprocessamento, sistemas de informação geográfica e análise de dados.</dd></div>
          <div><dt>Soluções tecnológicas</dt><dd>Organizar propostas de painéis, visualizadores e plataformas de consulta geográfica.</dd></div>
        </dl>
      </section>

      <section class="home-callout" aria-labelledby="about-future-title">
        <div class="shell home-section">
          <h2 id="about-future-title">Como o portal pode evoluir</h2>
          <p class="home-lead">Os catálogos atuais são demonstrativos. A evolução prevista inclui ampliar os temas de formação, detalhar os recursos e publicar os endereços de acesso à medida que forem definidos.</p>
          <div class="home-actions">
            <a class="btn home-button home-button-light" href="#/capacitacoes">Explorar capacitações</a>
            <a class="btn home-button home-button-outline" href="#/projetos-e-solucoes">Ver projetos e soluções</a>
          </div>
        </div>
      </section>
    </div>
  `;
}
