import type { Course, Project } from '../types/catalog';
import { territoryImages as images } from './home';

export const courses: Course[] = [
  {
    id: 'c1', slug: 'introducao-ao-power-bi', title: 'Introdução ao Power BI',
    category: 'Visualização de dados', modality: 'Autoinstrucional', status: 'demonstrativo', featured: true,
    description: 'Proposta de formação para importar dados, preparar tabelas e montar relatórios interativos no Power BI.',
    image: images.cerrado,
  },
  {
    id: 'c2', slug: 'fundamentos-de-geoprocessamento', title: 'Fundamentos de Geoprocessamento',
    category: 'Geotecnologias', modality: 'Autoinstrucional', status: 'demonstrativo', featured: true,
    description: 'Percurso introdutório sobre dados vetoriais e matriciais, sistemas de referência e operações de análise espacial.',
    image: images.para,
  },
  {
    id: 'c3', slug: 'analise-e-visualizacao-de-dados', title: 'Análise e Visualização de Dados',
    category: 'Visualização de dados', modality: 'Autoinstrucional', status: 'demonstrativo', featured: true,
    description: 'Proposta de formação para explorar bases de dados, escolher gráficos e comunicar padrões e comparações.',
    image: images.amazonia,
  },
  {
    id: 'c4', slug: 'introducao-aos-sistemas-de-informacao-geografica', title: 'Introdução aos Sistemas de Informação Geográfica',
    category: 'Geotecnologias', modality: 'Autoinstrucional', status: 'demonstrativo', featured: true,
    description: 'Introdução ao uso de camadas, atributos e simbologia para interpretar e produzir mapas em um SIG.',
    image: images.cerrado,
  },
];

export const projects: Project[] = [
  {
    id: 'p1', slug: 'monitoramento-de-pastagens', title: 'Monitoramento de Pastagens',
    category: 'Sensoriamento remoto', type: 'Painel', status: 'demonstrativo', featured: true,
    description: 'Proposta de acompanhamento da cobertura e das condições das pastagens por imagens de satélite.',
    image: images.para,
  },
  {
    id: 'p2', slug: 'plataforma-de-informacao-geografica', title: 'Plataforma de Informação Geográfica',
    category: 'Geoinformação', type: 'Plataforma', status: 'demonstrativo', featured: true,
    description: 'Proposta de consulta a mapas e camadas temáticas para leitura do território.',
    image: images.amazonia,
  },
  {
    id: 'p3', slug: 'painel-de-indicadores-institucionais', title: 'Painel de Indicadores Institucionais',
    category: 'Indicadores', type: 'Painel', status: 'demonstrativo', featured: false,
    description: 'Proposta de painel para organizar indicadores e facilitar a comparação entre recortes e períodos.',
    image: images.cerrado,
  },
  {
    id: 'p4', slug: 'visualizador-de-dados-territoriais', title: 'Visualizador de Dados Territoriais',
    category: 'Geoinformação', type: 'Visualizador', status: 'demonstrativo', featured: false,
    description: 'Proposta de visualizador para consultar dados em mapas e comparar diferentes recortes territoriais.',
    image: images.amazonia,
  },
];
