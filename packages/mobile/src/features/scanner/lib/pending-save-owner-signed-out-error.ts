export class PendingSaveOwnerSignedOutError extends Error {
  constructor() {
    super("The account that made this scan is signed out.");
  }
}
