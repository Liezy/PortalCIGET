import palmas from '../assets/palmas-amazonia-1.jpg';
import bananal from '../assets/ilha-do-bananal-landsat.png';
import jalapao from '../assets/veredas-jalapao.jpg';

export const territoryImages = {
  palmas: {
    src: palmas,
    place: 'Palmas e Lago do Lajeado, TO',
    alt: 'Imagem do satélite Amazônia-1 com a área urbana de Palmas às margens do Lago do Lajeado, no Tocantins',
    credit: 'INPE/OBT/DPI · Amazônia-1',
    caption: 'Palmas e Lago do Lajeado, TO · INPE/OBT/DPI · Amazônia-1',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:AMAZONIA_1_WFI_20210727_036_017_Palmas.jpg',
    license: { label: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  },
  bananal: {
    src: bananal,
    place: 'Norte da Ilha do Bananal, TO',
    alt: 'Imagem Landsat 5 em cores compostas com os rios e as áreas úmidas no norte da Ilha do Bananal, no Tocantins',
    credit: 'Landsat 5 · USGS/NASA',
    caption: 'Norte da Ilha do Bananal, TO · Landsat 5 · USGS/NASA',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Bananal-Island-North-End-Landsat-25-07-1992.png',
  },
  jalapao: {
    src: jalapao,
    place: 'Veredas do Jalapão, TO',
    alt: 'Fotografia de veredas entre trechos de cerrado no Jalapão, Tocantins',
    credit: 'Marcelo85photo',
    caption: 'Veredas do Jalapão, TO · Marcelo85photo',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Jalap%C3%A3o_-_Tocantins_-_Brasil.jpg',
    license: { label: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' },
  },
};
