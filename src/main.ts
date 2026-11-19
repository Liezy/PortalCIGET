import './styles/global.css';
import { renderFooter } from './components/footer';
import { renderHeader } from './components/header';
import { startRouter } from './utils/router';

const header = document.querySelector<HTMLElement>('#cabecalho')!;
const main = document.querySelector<HTMLElement>('#conteudo')!;
const footer = document.querySelector<HTMLElement>('#rodape')!;

renderHeader(header);
renderFooter(footer);
startRouter(main, header);

document.querySelector('.skip-link')!.addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView({ block: 'start' });
});
