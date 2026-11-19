export interface CatalogItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  image: { src: string; alt: string };
  status: 'demonstrativo' | 'disponível';
  featured: boolean;
  url?: string;
}

export interface Course extends CatalogItem {
  modality: string;
  hours?: number;
  platform?: string;
}

export interface Project extends CatalogItem {
  type: string;
  institution?: string;
}
