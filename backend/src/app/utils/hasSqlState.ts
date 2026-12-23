export function hasSqlState(error: unknown, sqlState: string): boolean {
  for (let cause: unknown = error; cause instanceof Error; cause = cause.cause) {
    if (("sqlState" in cause && cause.sqlState === sqlState) ||
        ("code" in cause && cause.code === sqlState)) {
      return true;
    }
  }
  return false;
}
