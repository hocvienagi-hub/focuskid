// Vercel serverless function: POST /api/coach
import { handleCoach } from '../server/focuskidAI.js';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  const result = await handleCoach(body);
  res.status(result.status).json(result.body);
}
