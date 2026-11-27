import type { IncomingMessage, ServerResponse } from 'node:http';
import { applyCors } from '../_lib/auth.js';
import { handleUploadIntent } from './upload.js';

interface RequestWithBody extends IncomingMessage {
  body?: any;
}

export default async function handler(req: RequestWithBody, res: ServerResponse) {
  applyCors(req, res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  await handleUploadIntent(req, res);
}
