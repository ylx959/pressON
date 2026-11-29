export type DomainErrorCode =
  | 'VALIDATION_FAILED'
  | 'INVALID_TRANSITION'
  | 'TASK_NOT_MUTABLE'
  | 'VERSION_CONFLICT'
  | 'NOT_FOUND'
  | 'BLOCK_IN_PAST';

export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
