// Conexion a PostgreSQL usando el pool de pg
const { Pool } = require('pg');

// Cargar credenciales desde .env si existe (Node 20+ nativo, sin dependencias)
try { process.loadEnvFile(); } catch (_) { /* .env no existe: usar variables del sistema */ }

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT || 5432,
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'postgres',
  database: process.env.PGDATABASE || 'marketplace_mexico'
});

module.exports = pool;