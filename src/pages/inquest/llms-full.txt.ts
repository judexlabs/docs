import type { APIRoute } from 'astro';
import { buildProductLlmsFull, loadEnglishLlmsRecords } from '../../lib/llms';

export const GET: APIRoute = () => {
  const records = loadEnglishLlmsRecords();
  const body = buildProductLlmsFull('inquest', records);

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
