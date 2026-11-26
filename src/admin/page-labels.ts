import type { Page } from '../types/page';

export const layouts: Record<Page['layout'], { label: string; description: string }> = {
  catalog: { label: 'Catálogo', description: 'Recursos em cartões, com busca e filtros.' },
  'visual-grid': { label: 'Grade visual', description: 'Cartões que destacam as imagens dos recursos.' },
  editorial: { label: 'Editorial', description: 'Texto, imagem de abertura e blocos de conteúdo.' },
  list: { label: 'Lista', description: 'Recursos em uma sequência compacta.' },
};

export const statuses: Record<Page['status'], string> = {
  published: 'Publicada',
  draft: 'Rascunho',
  unpublished: 'Despublicada',
};
