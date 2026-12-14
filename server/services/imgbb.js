export function isImgbbConfigured() {
  return Boolean(String(process.env.IMGBB_API_KEY || '').trim());
}

export async function uploadToImgbb({ base64, name = '' }) {
  const apiKey = String(process.env.IMGBB_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('IMGBB_API_KEY is not configured.');
  }

  const cleanBase64 = String(base64 || '').replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  if (!cleanBase64) {
    throw new Error('Image base64 payload is empty.');
  }

  const form = new FormData();
  form.append('image', cleanBase64);
  if (name) form.append('name', name);

  const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(20_000)
  });

  const payload = await res.json();
  if (!res.ok || !payload?.success || !payload?.data?.url) {
    throw new Error(payload?.error?.message || `ImgBB upload failed (HTTP ${res.status})`);
  }

  return {
    url: payload.data.display_url || payload.data.url,
    deleteUrl: payload.data.delete_url || ''
  };
}
