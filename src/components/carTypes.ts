export interface CarType {
  id: number | string;
  name: string;
  year: number | null;
  km: string;
  transmission: string;
  fuel: string;
  price: string;
  image: string;
  images?: string[];
  hasGallery?: boolean;
  link?: string;
}

export interface CarSpecification {
  label: string;
  value: string;
}

export interface CarDetails {
  images: string[];
  transmission: string;
  modelSpec?: string;
  specifications?: CarSpecification[];
  equipment?: string[];
  description?: string;
}
