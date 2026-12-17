// Explicit fail-closed error types for Workstream C local collection/publishing.

export class CollectorError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = "CollectorError";
    this.code = code;
  }
}

export class PackageError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`);
    this.name = "PackageError";
    this.code = code;
  }
}
