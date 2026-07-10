export abstract class DomainError extends Error {
  abstract readonly code: string;
}

export class NotFoundError extends DomainError {
  readonly code = "NOT_FOUND";
}

export class ValidationError extends DomainError {
  readonly code = "INVALID_INPUT";
}

export class ConflictError extends DomainError {
  readonly code = "CONFLICT";
}

export class ForbiddenError extends DomainError {
  readonly code = "FORBIDDEN";
}

export class InvalidCredentialsError extends ValidationError {
  constructor() {
    super("Invalid email or password.");
  }
}
