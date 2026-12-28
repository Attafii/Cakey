const MAX_LEGACY_IMAGE_LENGTH = 2_000_000;
const JPEG_DATA_URL = /^data:image\/jpeg;base64,\s*\/9j\/[a-z0-9+/]*={0,2}$/i;

export function getLocalTopperPhoto(value: string | null) {
  if (!value || value.length > MAX_LEGACY_IMAGE_LENGTH || !JPEG_DATA_URL.test(value)) return null;
  return value;
}
