import { getMediaBucket } from '../../../../lib/db';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ key: string }> | { key: string } }
) {
  const resolvedParams = await params;
  const key = resolvedParams.key;

  if (!key) {
    return new Response('Not Found', { status: 404 });
  }

  try {
    console.log('Fetching media for key:', key);
    const bucket = getMediaBucket();
    if (!bucket) {
      console.log('Bucket config error');
      return new Response('Bucket config error', { status: 500 });
    }

    console.log('Got bucket, calling bucket.get');
    const object = await bucket.get(key);

    if (object === null) {
      console.log('Object not found');
      return new Response('Not Found', { status: 404 });
    }

    console.log('Object found, setting headers');
    const headers = new Headers();
    object.writeHttpMetadata(headers as any);
    headers.set('etag', object.httpEtag);
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');

    console.log('Returning response');
    return new Response(object.body as any, {
      headers,
    });
  } catch (error: any) {
    console.error('Error fetching media:', error?.message, error?.stack);
    return new Response('Internal Server Error', { status: 500 });
  }
}
