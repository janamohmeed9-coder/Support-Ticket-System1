import { GridFilterModel } from './filter-model';

export interface SavedViewUser {
  id: number;
  email: string;
}

export interface SavedView {
  id: number;
  name?: string;
  config: GridFilterModel[];
  user: SavedViewUser;
}

export interface FilterViewRequest {
  name: string;
  userEmail: string;
  filters: GridFilterModel[];
}

export interface SavedViewFormValue {
  name: string;
  filters: GridFilterModel[];
}
