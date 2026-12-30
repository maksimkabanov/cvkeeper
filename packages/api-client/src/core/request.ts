import axios, { type AxiosResponse } from 'axios';
import { ApiError } from './ApiError';
import type { ApiRequestOptions } from './ApiRequestOptions';

/** Puts the values into `/api/notes/{id}`, each as one segment whatever it holds. */
const addressOf = ({ url, path = {} }: ApiRequestOptions) =>
  url.replace(/\{(.*?)\}/g, (placeholder, name: string) =>
    name in path ? encodeURIComponent(String(path[name])) : placeholder,
  );

function formOf(fields: Record<string, string | Blob | undefined>): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    if (value !== undefined) form.append(name, value);
  }
  return form;
}

/** The meaning of a status when the document of the api names none. */
const STATUS_TEXTS: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
};

function refusalOf(options: ApiRequestOptions, url: string, answer: AxiosResponse): ApiError {
  const { status, statusText, data } = answer;
  const message = options.errors?.[status] ?? STATUS_TEXTS[status] ?? `Unexpected answer: ${status}`;
  return new ApiError(options, { url, ok: false, status, statusText, body: data }, message);
}

/**
 * Sends a request with the global axios, whose interceptor refreshes a session (`refresh-on-unauthorized.ts`). An answer
 * of 400 and above rejects with an `ApiError`; no answer and an aborted `signal` reject with the error of axios.
 */
export async function request<T>(options: ApiRequestOptions): Promise<T> {
  const url = addressOf(options);
  const isForm = options.mediaType === 'multipart/form-data';
  try {
    const { status, data } = await axios.request({
      url,
      method: options.method,
      params: options.query,
      // `tag=a&tag=b`, as Express reads a list
      paramsSerializer: { indexes: null },
      data: isForm ? formOf(options.body as Record<string, string | Blob | undefined>) : options.body,
      headers: {
        Accept: 'application/json',
        // That of a form names its boundary, so whoever sends it writes it
        ...(options.mediaType !== undefined && !isForm && { 'Content-Type': options.mediaType }),
      },
      signal: options.signal,
    });
    return (status === 204 ? undefined : data) as T;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) throw refusalOf(options, url, error.response);
    throw error;
  }
}
