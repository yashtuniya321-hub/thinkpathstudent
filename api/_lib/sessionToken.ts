import crypto from 'node:crypto';
import {
  MAX_CLARIFICATIONS,
  MAX_HINTS_DEFAULT,
  MAX_TURNS,
  SessionState,
} from '../../shared/types.js';

function getSigningSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.GEMINI_API_KEY ||
    'thinkpath-local-dev-signing-secret-v1'
  );
}

export function createInitialSessionState(): SessionState {
  const hasKey =
    Boolean(process.env.GEMINI_API_KEY) &&
    process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here';

  return {
    sessionId: crypto.randomUUID(),
    turnsUsed: 0,
    maxTurns: MAX_TURNS,
    hintsUsed: 0,
    maxHints: MAX_HINTS_DEFAULT,
    clarificationUsed: false,
    maxClarifications: MAX_CLARIFICATIONS,
    status: 'active',
    outcome: 'in_progress',
    solutionUnlocked: false,
    fallbackMode: !hasKey,
    providerStatus: hasKey ? 'live' : 'unconfigured',
    visualCue: {
      stage: 'initial',
      low: 0,
      high: 8,
      mid: null,
      eliminatedIndices: [],
    },
    history: [],
    processedSubmissionIds: [],
    latestEvaluation: null,
    report: null,
  };
}

export function signSessionState(state: SessionState): string {
  const payload = Buffer.from(JSON.stringify(state), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionState | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as SessionState;
    if (!decoded || typeof decoded.sessionId !== 'string') return null;
    return decoded;
  } catch {
    return null;
  }
}
