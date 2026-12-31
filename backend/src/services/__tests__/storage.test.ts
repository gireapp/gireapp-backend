import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createAvatarUploadUrl, createUploadUrl } from '../storage';

function checksumParams(url: string): string[] {
  return [...new URL(url).searchParams.keys()].filter((name) => name.includes('checksum'));
}

describe('signed upload links', () => {
  beforeEach(() => {
    vi.stubEnv('S3_ENDPOINT', 'https://storage.example.com');
    vi.stubEnv('S3_REGION', 'auto');
    vi.stubEnv('S3_BUCKET', 'media');
    vi.stubEnv('S3_ACCESS_KEY_ID', 'test-key');
    vi.stubEnv('S3_SECRET_ACCESS_KEY', 'test-secret');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // The file is not known when the link is signed, so a checksum here is that of
  // an empty body and storage would refuse every real upload.
  it('carries no checksum for a lesson file', async () => {
    const { uploadUrl } = await createUploadUrl('notes.pdf');

    expect(checksumParams(uploadUrl)).toEqual([]);
  });

  it('carries no checksum for a profile photo', async () => {
    const { uploadUrl } = await createAvatarUploadUrl('me.png');

    expect(checksumParams(uploadUrl)).toEqual([]);
  });

  it('stays on the endpoint origin, the only one the site lets the browser reach', async () => {
    const { uploadUrl } = await createUploadUrl('notes.pdf');

    expect(new URL(uploadUrl).origin).toBe('https://storage.example.com');
  });
});
