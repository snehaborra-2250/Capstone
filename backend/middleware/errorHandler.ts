import { NextFunction, Request, Response } from 'express';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const status =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;

  if (status >= 500) {
    console.error('[BarCodeX Error]', err);
  }

  const message =
    err instanceof Error && status < 500
      ? err.message
      : status === 413
      ? 'Uploaded file exceeds the 5 MB limit.'
      : 'An unexpected server error occurred.';

  res.status(status).json({ error: message });
}
