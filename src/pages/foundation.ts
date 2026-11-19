export function renderNotFound(main: HTMLElement): void {
  main.innerHTML = `
    <section class="shell page-intro">
      <h1>Página não encontrada</h1>
      <p>Confira o endereço ou volte ao início do portal.</p>
      <a class="btn btn-primary mt-6" href="#/">Voltar ao início</a>
    </section>
  `;
}
