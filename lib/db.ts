import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { D1Database, R2Bucket } from '@cloudflare/workers-types';

type AppEnv = {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
};

export function getDb(): D1Database {
  const { env } = getCloudflareContext();
  return (env as AppEnv).DB;
}

export function getMediaBucket(): R2Bucket {
  const { env } = getCloudflareContext();
  return (env as AppEnv).MEDIA_BUCKET;
}
