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

export class AccountEmailExistsError extends ConflictError {
  constructor() {
    super("An account with this email already exists.");
  }
}

export class AccountPasswordTooShortError extends ValidationError {
  constructor() {
    super("Password must be at least 8 characters.");
  }
}

export class AccountInvalidTimezoneError extends ValidationError {
  constructor() {
    super("Invalid timezone.");
  }
}

export class AccountInvalidRoleError extends ValidationError {
  constructor() {
    super("Invalid role.");
  }
}
