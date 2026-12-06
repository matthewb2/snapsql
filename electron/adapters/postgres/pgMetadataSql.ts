export const PG_LIST_SCHEMAS = `
SELECT schema_name AS name
FROM information_schema.schemata
WHERE schema_name NOT IN ('pg_catalog', 'information_schema')
ORDER BY schema_name
`;

export const PG_LIST_TABLES = `
SELECT table_schema AS schema,
       table_name   AS name,
       CASE WHEN table_type = 'VIEW' THEN 'view' ELSE 'table' END AS type
FROM information_schema.tables
WHERE table_schema = $1
  AND table_type IN ('BASE TABLE', 'VIEW')
ORDER BY table_type, table_name
`;

export const PG_LIST_COLUMNS = `
SELECT c.column_name AS name,
       c.data_type   AS "dataType",
       c.is_nullable = 'YES' AS nullable,
       COALESCE(pk.is_primary, false) AS "isPrimaryKey",
       c.column_default AS "defaultValue",
       c.ordinal_position AS ordinal
FROM information_schema.columns c
LEFT JOIN (
  SELECT kcu.table_schema, kcu.table_name, kcu.column_name, true AS is_primary
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.table_schema = kcu.table_schema
  WHERE tc.constraint_type = 'PRIMARY KEY'
) pk ON pk.table_schema = c.table_schema
    AND pk.table_name = c.table_name
    AND pk.column_name = c.column_name
WHERE c.table_schema = $1 AND c.table_name = $2
ORDER BY c.ordinal_position
`;
