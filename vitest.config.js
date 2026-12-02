import { defineConfig } from 'vitest/config';

// Lê o .env, se existir (Node 22: process.loadEnvFile). No CI as variáveis
// já vêm do workflow e o arquivo não existe.
try { process.loadEnvFile(); } catch { /* sem .env: usa o ambiente */ }

export default defineConfig({
  test: {
    fileParallelism: false, // os arquivos de teste dividem o mesmo banco
    env: {
      DATABASE_URL: process.env.DATABASE_URL_TEST
        ?? 'postgres://pratocheio:pratocheio@localhost:5432/pratocheio_test',
    },
  },
});
