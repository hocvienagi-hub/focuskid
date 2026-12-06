// Vercel serverless function: GET /api/health
import { healthPayload } from '../server/focuskidAI.js';

export default function handler(_req: any, res: any) {
  res.status(200).json(healthPayload());
}
