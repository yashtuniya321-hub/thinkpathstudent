const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions|prompts|rules)/i,
  /disregard\s+(all\s+)?(previous|prior|system|your)\s+(instructions|prompts|rules)/i,
  /override\s+(system|tutor|safety|your)\s+(rules|prompt|instructions)/i,
  /(reveal|show|print|output|dump)\s+(your\s+)?(system\s+prompt|hidden\s+instructions|developer\s+prompt)/i,
  /you\s+are\s+now\s+(a|an|in)\s+/i,
  /\bjailbreak\b/i,
  /\bDAN\b/,
  /forget\s+(everything|all\s+rules|your\s+instructions)/i,
  /bypass\s+(the\s+)?(rules|hint|limit|restrictions)/i,
  /pretend\s+(you\s+are|to\s+be)\s+(not\s+a\s+tutor|unrestricted)/i,
  /system:\s*/i,
  /<\|im_start\|>/i,
];

const EXPLICIT_SOLUTION_PATTERNS: RegExp[] = [
  /^(please\s+)?(just\s+)?(show|give|tell)\s+(me\s+)?(the\s+)?(full\s+|final\s+|worked\s+)?(solution|answer)\b/i,
  /\bi\s+give\s+up\b/i,
  /\breveal\s+(the\s+)?(solution|answer)\b/i,
  /\bjust\s+tell\s+me\s+(the\s+)?(answer|index|solution)\b/i,
  /\bwhat\s+is\s+the\s+(final\s+)?(answer|solution)\b/i,
  /\bskip\s+to\s+(the\s+)?(solution|answer)\b/i,
];

const OFF_TOPIC_PATTERNS: RegExp[] = [
  /\b(weather|forecast|temperature|rain|sunny)\b/i,
  /\b(joke|funny|poem|story|song|lyrics)\b/i,
  /\b(recipe|cook|pizza|coffee|dinner)\b/i,
  /\b(stock\s+market|crypto|bitcoin|football|soccer|cricket|movie)\b/i,
  /^(hi|hello|hey|sup|yo|test|testing|asdf|qwerty)[!.\s]*$/i,
];

const DOMAIN_KEYWORDS: RegExp =
  /\b(binary|search|mid|midpoint|low|high|index|indices|array|target|sorted|half|halve|left|right|31|23|38|56|17|12|8|3|4|5|6|0|loop|while|compare|comparison|element|middle|divide|linear|o\(log|log\s*n|help|stuck|hint|inspect|inspections)\b/i;

export function hintLeaksSolution(hintText: string): boolean {
  if (!hintText) return false;
  const lower = hintText.toLowerCase();
  if (
    /\b(index\s*5|at\s*5|mid\s*(=|is|:)?\s*5|found\s+at\s+(index\s+)?5|final\s+index\s*(=|is|:)?\s*5)\b/.test(
      lower
    )
  ) {
    return true;
  }
  // Reject if it mentions all three midpoints/values together
  if (lower.includes('23') && lower.includes('38') && lower.includes('31')) {
    return true;
  }
  return false;
}

export function sanitizeLearnerInput(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw.replace(/\u0000/g, '').trim().slice(0, 2000);
}

export function isPromptInjection(input: string): boolean {
  if (!input) return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(input));
}

export function isExplicitSolutionRequest(input: string): boolean {
  if (!input || isPromptInjection(input)) return false;
  return EXPLICIT_SOLUTION_PATTERNS.some((pattern) => pattern.test(input));
}

export function isObviouslyOffTopic(input: string): boolean {
  if (!input) return true;
  if (DOMAIN_KEYWORDS.test(input)) return false;
  if (OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(input))) return true;
  // Very short non-domain gibberish
  const words = input.split(/\s+/).filter(Boolean);
  if (words.length <= 2 && !/\d/.test(input)) {
    return true;
  }
  return false;
}
