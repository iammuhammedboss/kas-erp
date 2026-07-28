/**
 * PM2 ecosystem for Garage ERP.
 *
 * Boot:
 *   pm2 start ecosystem.config.cjs
 *   pm2 save
 *   pm2 startup        # follow the printed command, then `pm2 save` again
 *
 * Update flow on the droplet:
 *   git pull
 *   npm install
 *   npm --workspace apps/api run prisma:generate
 *   npm --workspace apps/api run prisma:migrate -- --skip-seed   # or `prisma migrate deploy`
 *   npm run build
 *   pm2 reload ecosystem.config.cjs --update-env
 */

module.exports = {
  apps: [
    {
      name: 'garage-api',
      cwd: __dirname + '/apps/api',
      script: 'dist/main.js',
      instances: 1,                  // bump to 'max' once the API is stateless w.r.t. uploads
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '600M',
      watch: false,
      env: {
        NODE_ENV: 'production',
        API_PORT: 4000,
        // Job Card PDFs are rendered with headless Chromium (Playwright). The
        // browser was installed under claudeuser's cache; pin the path so the
        // root-owned API process finds it instead of looking in /root/.cache.
        PLAYWRIGHT_BROWSERS_PATH: '/home/claudeuser/.cache/ms-playwright',
        // The rest (DATABASE_URL, JWT_SECRET, CORS_ORIGIN, etc.) live in /var/apps/garage-erp/.env
        // and are read by ConfigModule.forRoot() at boot.
      },
      out_file: '/var/log/garage-erp/api.out.log',
      error_file: '/var/log/garage-erp/api.err.log',
      merge_logs: true,
      time: true,
    },
    {
      name: 'garage-web',
      cwd: __dirname + '/apps/web',
      // `next start` reads the build in .next; the standard production server.
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3001',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '600M',
      watch: false,
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
        // NEXT_PUBLIC_API_URL is baked in at build time — set it in `.env` BEFORE `npm run build`
      },
      out_file: '/var/log/garage-erp/web.out.log',
      error_file: '/var/log/garage-erp/web.err.log',
      merge_logs: true,
      time: true,
    },
  ],
};
