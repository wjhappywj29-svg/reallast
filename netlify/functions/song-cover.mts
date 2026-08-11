import { getStore } from '@netlify/blobs';

const STORE_NAME = 'navi-songbook-data';
const COVER_PREFIX = 'covers/';

export default async (request: Request) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }

  const id = new URL(request.url).searchParams.get('id') || '';
  if (!/^[a-f0-9]{64}$/.test(id)) return new Response('Not found', { status: 404 });

  try {
    const store = getStore({ name: STORE_NAME, consistency: 'strong' });
    const entry = await store.getWithMetadata(`${COVER_PREFIX}${id}`, { type: 'arrayBuffer' });
    if (!entry) return new Response('Not found', { status: 404 });

    const metadata = entry.metadata as { contentType?: string } | undefined;
    return new Response(request.method === 'HEAD' ? null : entry.data, {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Type': metadata?.contentType || 'image/jpeg',
        'ETag': `"${id}"`,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('NAVI cover image error:', error);
    return new Response('Image temporarily unavailable', {
      status: 503,
      headers: { 'Cache-Control': 'no-store', 'Retry-After': '5' },
    });
  }
};

export const config = { path: '/api/song-cover' };
