import { Response } from "express";

/** Minimal jest-mocked Express Response with chainable status()/json(). */
export function mockResponse(): Response {
  const res = {} as Response;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

/** Flush the microtask queue so fire-and-forget promise chains settle. */
export function flushPromises(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}
