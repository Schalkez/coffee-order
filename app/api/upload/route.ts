import { getMediaBucket } from '../../../lib/db';
import { jsonError, jsonOk } from '../../../lib/api';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return jsonError('bad_request', 'Vui lòng cung cấp file.', 400);
    }

    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE) {
      return jsonError(
        'bad_request',
        'Kích thước file không được vượt quá 10MB.',
        400
      );
    }

    const bucket = getMediaBucket();
    if (!bucket) {
      return jsonError('server_error', 'Bucket chưa được cấu hình.', 500);
    }

    // Generate unique filename
    const ext = file.name.split('.').pop() || 'webp';
    const filename = `${crypto.randomUUID()}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();

    await bucket.put(filename, arrayBuffer, {
      httpMetadata: {
        contentType: file.type || 'application/octet-stream',
      },
    });

    const imageUrl = `/api/media/${filename}`;

    return jsonOk({ url: imageUrl }, { status: 201 });
  } catch (error: any) {
    console.error('Upload error:', error);
    return jsonError('server_error', 'Lỗi khi upload ảnh.', 500);
  }
}
