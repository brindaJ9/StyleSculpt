import { ClothingCategory } from './clothing-item.model';

export interface ClothingMetadata {
  name: string;
  category: ClothingCategory;
  color: string;
  season: string[];
  occasions: string[];
  styleTags: string[];
}
