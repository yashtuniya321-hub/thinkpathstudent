import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { TutorApiRequest } from '../shared/types.js';
import { signSessionState, verifySessionToken } from './_lib/sessionToken.js';
import { processTutorAction } from './_lib/tutorController.js';

const RequestSchema = z.object({
  sessionToken: z.string().optional(),
  action: z.enum(['submit_attempt', 'show_solution', 'new_run']),
  message: z.string().max(2500).optional(),
  submissionId: z.string().min(1).max(128),
});

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  if ('body' in req && (req as { body?: unknown }).body !== undefined) {
    return (req as { body?: unknown }).body;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const rawBody = await readJsonBody(req);
    const parsed = RequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      sendJson(res, 400, {
        error: 'Invalid request payload',
        details: parsed.error.flatten(),
      });
      return;
    }

    const body: TutorApiRequest = parsed.data;
    const currentState =
      body.action === 'new_run'
        ? null
        : verifySessionToken(body.sessionToken);

    const result = await processTutorAction(currentState, body);
    const nextToken = signSessionState(result.state);

    sendJson(res, 200, {
      sessionToken: nextToken,
      state: result.state,
      latestMessage: result.latestMessage,
      deduplicated: result.deduplicated,
    });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
}
