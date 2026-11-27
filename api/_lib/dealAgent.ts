/**
 * Deals qualification agent (deterministic rules engine).
 *
 * This runs server-side only. It is deliberately NOT an LLM call: the score must be
 * reproducible, auditable, and free of prompt-injection risk from buyer-supplied text.
 * Every point awarded carries a human-readable reason so the sales desk can see why a
 * deal was ranked the way it was.
 */

export type DealTier = 'A' | 'B' | 'C';

export interface DealQualificationInput {
  fullName?: string;
  companyName?: string;
  email?: string;
  phone?: string;
  productType?: string;
  quantity?: string;
  exportMarket?: string;
  specifications?: string;
  attachments?: Array<{ type?: string; name?: string }>;
}

export interface DealQualification {
  score: number;
  tier: DealTier;
  reasons: string[];
  recommendedAction: string;
  model: 'rules-v1';
  qualifiedAt: string;
}

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'icloud.com',
  'aol.com',
  'protonmail.com',
  'proton.me',
  'mail.com',
  'yandex.com',
]);

const KNOWN_FORMATS = [
  'wallpaper',
  'upholstery',
  'curtain',
  'drapery',
  'waterfall',
  'hanger',
  'ring swatch',
  'sample card',
  'storyboard',
];

function parseQuantity(quantity: string | undefined): number {
  if (!quantity) return 0;
  const match = quantity.replace(/,/g, '').match(/\d+/);
  if (!match) return 0;
  const value = Number.parseInt(match[0], 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function emailDomain(email: string | undefined): string {
  if (!email) return '';
  const at = email.lastIndexOf('@');
  return at === -1 ? '' : email.slice(at + 1).trim().toLowerCase();
}

/**
 * Scores a B2B inquiry out of 100 across quantity, market, contact completeness,
 * specification depth, uploaded references, format fit and corporate email domain.
 */
export function qualifyDeal(
  input: DealQualificationInput,
  now: Date = new Date()
): DealQualification {
  const reasons: string[] = [];
  let score = 0;

  // Quantity — 20 points
  const units = parseQuantity(input.quantity);
  if (units >= 500) {
    score += 20;
    reasons.push(`+20 quantity: ${units} units (volume order)`);
  } else if (units >= 250) {
    score += 16;
    reasons.push(`+16 quantity: ${units} units (mid-volume)`);
  } else if (units >= 100) {
    score += 12;
    reasons.push(`+12 quantity: ${units} units`);
  } else if (units >= 50) {
    score += 8;
    reasons.push(`+8 quantity: ${units} units`);
  } else if (units > 0) {
    score += 4;
    reasons.push(`+4 quantity: ${units} units (small batch)`);
  } else {
    reasons.push('+0 quantity: no numeric batch size supplied');
  }

  // Export market — 15 points
  const market = (input.exportMarket || '').trim();
  if (market && !/^international export$/i.test(market)) {
    score += 15;
    reasons.push(`+15 market: named destination (${market})`);
  } else {
    score += 4;
    reasons.push('+4 market: destination not specified');
  }

  // Contact completeness — 15 points
  if ((input.phone || '').trim().length >= 6) {
    score += 8;
    reasons.push('+8 contact: direct phone/WhatsApp supplied');
  }
  const company = (input.companyName || '').trim();
  const personal = (input.fullName || '').trim();
  if (company && company.toLowerCase() !== personal.toLowerCase()) {
    score += 7;
    reasons.push('+7 contact: trading company named');
  }

  // Specification depth — 20 points
  const specLength = (input.specifications || '').trim().length;
  if (specLength >= 120) {
    score += 20;
    reasons.push('+20 brief: detailed technical specification');
  } else if (specLength >= 40) {
    score += 12;
    reasons.push('+12 brief: partial specification supplied');
  } else if (specLength > 0) {
    score += 6;
    reasons.push('+6 brief: minimal specification supplied');
  } else {
    reasons.push('+0 brief: no specification supplied');
  }

  // Uploaded references — 10 points (+ video signal, capped later)
  const attachments = Array.isArray(input.attachments) ? input.attachments : [];
  if (attachments.length > 0) {
    score += 10;
    reasons.push(`+10 references: ${attachments.length} file(s) attached`);
  }
  if (attachments.some((a) => a.type === 'video')) {
    score += 5;
    reasons.push('+5 references: video walkthrough attached');
  }

  // Format fit — 10 points
  const product = (input.productType || '').toLowerCase();
  if (KNOWN_FORMATS.some((format) => product.includes(format))) {
    score += 10;
    reasons.push('+10 fit: requested format is in the core OEM range');
  }

  // Corporate domain — 10 points
  const domain = emailDomain(input.email);
  if (domain && !FREE_EMAIL_DOMAINS.has(domain)) {
    score += 10;
    reasons.push(`+10 email: corporate domain (${domain})`);
  } else if (domain) {
    reasons.push('+0 email: free-mail domain, verify buying authority');
  } else {
    reasons.push('+0 email: no usable domain');
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  const tier: DealTier = score >= 70 ? 'A' : score >= 45 ? 'B' : 'C';

  const recommendedAction =
    tier === 'A'
      ? 'Route to senior export desk and issue a pro-forma quote within 24 hours.'
      : tier === 'B'
        ? 'Confirm batch size and missing specifications, then schedule a technical call.'
        : 'Send the catalogue and sample-pack options; follow up in 7 days.';

  return {
    score,
    tier,
    reasons,
    recommendedAction,
    model: 'rules-v1',
    qualifiedAt: now.toISOString(),
  };
}
