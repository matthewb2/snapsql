export interface SchemaInfo {
  name: string;
}

export interface TableInfo {
  schema: string;
  name: string;
  type: 'table' | 'view';
}

export interface ColumnInfo {
  name: string;
  dataType: string;
  nullable: boolean;
  isPrimaryKey: boolean;
  defaultValue?: string | null;
  ordinal: number;
}

export interface TableMetadata {
  schema: string;
  table: string;
  columns: ColumnInfo[];
  primaryKey: string[];
}
