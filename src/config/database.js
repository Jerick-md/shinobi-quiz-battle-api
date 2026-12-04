// Database settings for BOTH the running API and sequelize-cli.
// Values come from .env - nothing secret is written in this file.
const env = require('./env');

const useDatabaseUrl = env.db.url && env.nodeEnv !== 'test';
const connection = useDatabaseUrl
  ? { use_env_variable: 'DATABASE_URL' }
  : {
      username: env.db.user,
      password: env.db.password,
      database: env.nodeEnv === 'test' ? `${env.db.name}_test` : env.db.name,
      host: env.db.host,
      port: env.db.port,
    };

const settings = {
  ...connection,
  dialect: 'postgres',
  ...(useDatabaseUrl && env.db.ssl
    ? { dialectOptions: { ssl: { require: true, rejectUnauthorized: false } } }
    : {}),
  logging: false,
  // Track seeders in a table, the same way migrations are tracked,
  // so running "db:seed:all" twice does not insert the data twice.
  seederStorage: 'sequelize',
  pool: { max: 10, min: 0, idle: 10000 },
};

module.exports = {
  development: settings,
  test: settings,
  production: settings,
};
