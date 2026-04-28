type ApiErrorBody = {
  error?: {
    message?: string;
  };
};

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return typeof value === 'object' && value !== null && 'error' in value;
}

export async function requestJson<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(url, init);
  const data: unknown = await response.json();

  if (!response.ok) {
    throw new Error(
      isApiErrorBody(data) && data.error?.message
        ? data.error.message
        : 'Request failed.'
    );
  }

  return data as T;
}

export function formatVnd(value: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);
}
