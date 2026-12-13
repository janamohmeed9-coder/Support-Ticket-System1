export interface GridFilterModel {
  id: string;
  firstFilter: FilterItemModel;
  relation: FilterRelation ;
  children: GridFilterModel[] ;
}

export enum FilterRelation{
  AND = "AND",
  OR = "OR",
  NULL = "NULL",
}

export interface FilterItemModel {
  field: string;
  operation: FilterOperations,
  value: string | number | Date | boolean | null | Array<any>;
}

export enum FilterOperations{
  EQUAL = "EQUAL",
  IS_NOT_NULL = "IS_NOT_NULL",
  IS_NULL = "IS_NULL",
  CONTAINS = "CONTAINS",
  IN = "IN",
  NOT_EQUAL = "NOT_EQUAL",
  GREATER_THAN = "GREATER_THAN",
  SMALLER_THAN = "SMALLER_THAN"
}
