import { SourceAdapter } from './adapter.js';

class ApprovedJsonFeedAdapter extends SourceAdapter {
  async check() {
    if (!this.source.feedUrl) return [];
    const feedUrl = new URL(this.source.feedUrl);
    if (feedUrl.protocol !== 'https:') throw new Error('Source feed must use HTTPS.');
    if (feedUrl.hostname.toLowerCase() !== this.source.officialHost?.toLowerCase()) {
      throw new Error('Source feed host is not the configured official host.');
    }

    const headers = { Accept: 'application/json' };
    if (this.source.apiKeyEnvName) {
      const apiKey = process.env[this.source.apiKeyEnvName];
      if (!apiKey) throw new Error('Approved source API key is not configured.');
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(feedUrl, { headers, signal: controller.signal });
      if (!response.ok) throw new Error(`Source feed returned HTTP ${response.status}.`);
      const body = await response.json();
      return Array.isArray(body) ? body : (body.records || body.results || body.data || []);
    } finally {
      clearTimeout(timeout);
    }
  }
}

export function createSourceAdapter(source) {
  return new ApprovedJsonFeedAdapter(source);
}
