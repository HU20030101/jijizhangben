import fs from 'node:fs';
import path from 'node:path';
import type { Connect, Plugin } from 'vite';

const MAX_BYTES = 8 * 1024 * 1024;

function readBills(filePath: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
}

/**
 * Tiny dev-server persistence layer.
 * GET  /api/bills -> JSON array from data/bills.json (or [])
 * POST /api/bills -> atomically write the posted array to data/bills.json
 */
export function billsFileStorage(filePath = path.resolve(process.cwd(), 'data', 'bills.json')): Plugin {
  return {
    name: 'bills-file-storage',
    configureServer(server) {
      server.middlewares.use('/api/bills', ((req, res, next) => {
        if (req.method === 'GET') {
          const data = readBills(filePath);
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(Array.isArray(data) ? data : []));
          return;
        }
        if (req.method === 'POST' || req.method === 'PUT') {
          let body = '';
          let overflow = false;
          req.on('data', (chunk: Buffer) => {
            body += chunk;
            if (body.length > MAX_BYTES) {
              overflow = true;
              req.destroy();
            }
          });
          req.on('end', () => {
            if (overflow) return;
            try {
              const parsed = JSON.parse(body || 'null');
              if (!Array.isArray(parsed)) throw new Error('expected array');
              fs.mkdirSync(path.dirname(filePath), { recursive: true });
              const tmp = `${filePath}.tmp`;
              fs.writeFileSync(tmp, JSON.stringify(parsed, null, 2), 'utf-8');
              fs.renameSync(tmp, filePath);
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ ok: true, count: parsed.length }));
            } catch {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false }));
            }
          });
          return;
        }
        next();
      }) as Connect.NextHandleFunction);
    },
  };
}
