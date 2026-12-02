import { execSync } from 'node:child_process';

export default function setup() {
  execSync('prisma migrate reset --force --skip-seed --skip-generate', {
    stdio: 'inherit',
    env: {
      ...process.env,
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? 'postgresql://emedik:emedik@localhost:5432/emedik_test',
    },
  });
}
