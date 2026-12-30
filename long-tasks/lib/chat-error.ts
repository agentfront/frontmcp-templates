const PAYMENT_REQUIRED = 402;

/** AI Gateway answers 402 when a budget is used up. The AI SDK may wrap that error in another one. */
function isOutOfBudget(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { statusCode, cause } = error as { statusCode?: number; cause?: unknown };
  return statusCode === PAYMENT_REQUIRED || isOutOfBudget(cause);
}

/** What a visitor of the shared chat reads. The details stay in the log. */
export function describeChatError(error: unknown): string {
  return isOutOfBudget(error) ? 'The shared chat has used its budget for now. Use your own key.' : 'The model could not answer.';
}
