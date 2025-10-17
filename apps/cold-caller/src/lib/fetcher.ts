export async function fetcher<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const response = await fetch(input, init);
  if (!response.ok) {
    const error = new Error("Failed to fetch data");
    (error as any).status = response.status;
    throw error;
  }
  return (await response.json()) as T;
}
