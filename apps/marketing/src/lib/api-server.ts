export const apiServerFetch = async (
  path: string,
  requestOptions: RequestInit = {}
) => {
  const headers: Record<string, string> = (requestOptions.headers as Record<
    string,
    string
  >) || {
    'Content-Type': 'application/json',
  };

  const origin = process.env.NEXT_PUBLIC_API_URL || 'https://api.abtme.nyc';
  return fetch(`${origin.replace(/\/$/, '')}${path}`, {
    headers,
    body: requestOptions.body,
    ...requestOptions,
  });
};
