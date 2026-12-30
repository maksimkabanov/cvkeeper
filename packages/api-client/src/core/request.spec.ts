import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import axios from 'axios';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { ApiError } from './ApiError';
import { request } from './request';

let server: Server;
let received: { method?: string; url?: string; type?: string; body: string };
let answer: { status: number; body?: object } | undefined;

const bodyOf = async (message: IncomingMessage) => {
  const chunks: Buffer[] = [];
  for await (const chunk of message) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString();
};

beforeAll(async () => {
  server = createServer((message, response) => {
    void bodyOf(message).then((body) => {
      received = { method: message.method, url: message.url, type: message.headers['content-type'], body };
      // Without an answer the request stays open
      if (!answer) return;
      response.writeHead(answer.status, { 'Content-Type': 'application/json' });
      response.end(answer.body && JSON.stringify(answer.body));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  axios.defaults.baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  delete axios.defaults.baseURL;
  server.closeAllConnections();
  server.close();
});

beforeEach(() => {
  answer = { status: 200, body: { id: 'n1' } };
});

it('sends the parts of a request and gives the answer', async () => {
  const sent = request({
    method: 'PATCH',
    url: '/api/notes/{id}',
    path: { id: 'a/b?c' },
    query: { tag: ['x', 'y z'], limit: 5, none: undefined },
    body: { text: 'Hi' },
    mediaType: 'application/json',
  });

  await expect(sent).resolves.toEqual({ id: 'n1' });
  expect(received).toEqual({
    method: 'PATCH',
    url: '/api/notes/a%2Fb%3Fc?tag=x&tag=y+z&limit=5',
    type: 'application/json',
    body: '{"text":"Hi"}',
  });
});

it('sends a file as a form, with its name', async () => {
  await request({
    method: 'POST',
    url: '/api/files',
    body: { file: new File(['text'], 'cv.pdf', { type: 'application/pdf' }), note: undefined },
    mediaType: 'multipart/form-data',
  });

  expect(received.type).toMatch(/^multipart\/form-data; boundary=/);
  expect(received.body).toContain('name="file"; filename="cv.pdf"');
  expect(received.body).not.toContain('note');
});

it('gives nothing for an answer without a body', async () => {
  answer = { status: 204 };

  await expect(request({ method: 'DELETE', url: '/api/notes/1' })).resolves.toBeUndefined();
});

it('rejects a refusal with its status, its body and what the api says of it', async () => {
  answer = { status: 409, body: { code: 'TAKEN' } };

  const error = await request({ method: 'GET', url: '/api/notes', errors: { 409: 'Taken' } }).catch((e: unknown) => e);

  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ status: 409, body: { code: 'TAKEN' }, message: 'Taken' });
});

it('stops when nobody needs the answer', async () => {
  answer = undefined;
  const controller = new AbortController();
  const sent = request({ method: 'GET', url: '/api/notes', signal: controller.signal });
  controller.abort();

  await expect(sent).rejects.toSatisfy(axios.isCancel);
});
