import type { ColumnInfo, SchemaInfo, TableInfo, TableMetadata } from '../../src/shared/types/metadata.js';

type ConnCache = {
  schemas?: SchemaInfo[];
  tables: Map<string, TableInfo[]>; // schema -> tables
  tableMeta: Map<string, TableMetadata>; // schema.table -> meta
};

export class MetadataCache {
  private byConn = new Map<string, ConnCache>();

  private ensure(connectionId: string): ConnCache {
    let c = this.byConn.get(connectionId);
    if (!c) {
      c = { tables: new Map(), tableMeta: new Map() };
      this.byConn.set(connectionId, c);
    }
    return c;
  }

  getSchemas(connectionId: string): SchemaInfo[] | undefined {
    return this.byConn.get(connectionId)?.schemas;
  }
  setSchemas(connectionId: string, schemas: SchemaInfo[]): void {
    this.ensure(connectionId).schemas = schemas;
  }

  getTables(connectionId: string, schema: string): TableInfo[] | undefined {
    return this.byConn.get(connectionId)?.tables.get(schema);
  }
  setTables(connectionId: string, schema: string, tables: TableInfo[]): void {
    this.ensure(connectionId).tables.set(schema, tables);
  }

  getTableMeta(connectionId: string, schema: string, table: string): TableMetadata | undefined {
    return this.byConn.get(connectionId)?.tableMeta.get(`${schema}.${table}`);
  }
  setTableMeta(connectionId: string, meta: TableMetadata): void {
    this.ensure(connectionId).tableMeta.set(`${meta.schema}.${meta.table}`, meta);
  }

  clearConnection(connectionId: string): void {
    this.byConn.delete(connectionId);
  }
}
