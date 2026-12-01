import type { MedlinePlusItem, MedlinePlusResponse } from '../../src/types/assessment.js';

const MEDLINEPLUS_ENDPOINT = 'https://wsearch.nlm.nih.gov/ws/query';
const ALLOWED_URL_PREFIXES = [
  'https://medlineplus.gov/',
  'https://www.medlineplus.gov/',
  'https://nlm.nih.gov/',
  'https://www.nlm.nih.gov/',
];

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

export function stripHtmlAndNormalize(raw: string): string {
  // Decode entities first so encoded <script> tags are also stripped
  const decoded = decodeXmlEntities(raw);
  return decoded
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isTrustedMedlineUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_URL_PREFIXES.some((prefix) => parsed.href.startsWith(prefix));
  } catch {
    return false;
  }
}

export function parseMedlinePlusXml(xml: string, query: string): MedlinePlusResponse {
  const countMatch = xml.match(/<count>(\d+)<\/count>/i);
  const total = countMatch?.[1] ? Number.parseInt(countMatch[1], 10) : 0;

  const results: MedlinePlusItem[] = [];
  const docRegex = /<document\b[^>]*url="([^"]+)"[^>]*>([\s\S]*?)<\/document>/gi;
  let docMatch: RegExpExecArray | null;

  while ((docMatch = docRegex.exec(xml)) !== null) {
    const rawUrl = decodeXmlEntities(docMatch[1] ?? '').trim();
    const docBody = docMatch[2] ?? '';

    if (!isTrustedMedlineUrl(rawUrl)) {
      continue;
    }

    const extractContent = (name: string): string => {
      const regex = new RegExp(
        `<content\\b[^>]*name="${name}"[^>]*>([\\s\\S]*?)<\\/content>`,
        'i'
      );
      const match = docBody.match(regex);
      return match?.[1] ? stripHtmlAndNormalize(match[1]) : '';
    };

    const title = extractContent('title');
    const snippet = extractContent('snippet') || extractContent('FullSummary');
    const organization = extractContent('organizationName') || 'National Library of Medicine (NIH)';

    if (title) {
      results.push({
        title: title.slice(0, 180),
        url: rawUrl,
        snippet: snippet.slice(0, 420),
        organization: organization.slice(0, 120),
      });
    }
  }

  return {
    query,
    total,
    source: 'MedlinePlus (U.S. National Library of Medicine, NIH)',
    attribution: 'Health topic summaries provided by MedlinePlus Web Service (medlineplus.gov).',
    results,
  };
}

export async function searchMedlinePlus(
  term: string,
  fetchImpl: typeof fetch = fetch
): Promise<MedlinePlusResponse> {
  const cleanTerm = term.trim().slice(0, 100);
  const url = `${MEDLINEPLUS_ENDPOINT}?db=healthTopics&term=${encodeURIComponent(cleanTerm)}&retmax=8`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Accept: 'application/xml, text/xml',
        'User-Agent': 'MediSense-AI-HealthEducation/1.0',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Upstream status ${response.status}`);
    }

    const xml = await response.text();
    return parseMedlinePlusXml(xml, cleanTerm);
  } catch {
    return {
      query: cleanTerm,
      total: 0,
      source: 'MedlinePlus (U.S. National Library of Medicine, NIH)',
      attribution: 'Live MedlinePlus Web Service is currently unreachable.',
      results: [],
      fallback: true,
      message:
        'Unable to reach the live MedlinePlus Web Service right now. MediSense AI does not fabricate medical references. You can visit medlineplus.gov directly or try again shortly.',
    };
  } finally {
    clearTimeout(timeout);
  }
}
