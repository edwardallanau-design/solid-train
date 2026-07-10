import { DomainError } from "@/lib/errors";
import type { ActionResult } from "@/lib/types";

export function withActionHandler<Args extends unknown[], T>(
  operation: string,
  fn: (...args: Args) => Promise<T>,
) {
  return async (...args: Args): Promise<ActionResult<T>> => {
    try {
      const data = await fn(...args);
      console.log(JSON.stringify({ level: "info", operation, outcome: "success" }));
      return { success: true, data };
    } catch (err) {
      if (err instanceof DomainError) {
        console.log(
          JSON.stringify({ level: "warn", operation, outcome: "rejected", code: err.code }),
        );
        return { success: false, error: { code: err.code, message: err.message } };
      }
      console.log(
        JSON.stringify({
          level: "error",
          operation,
          outcome: "failed",
          error: err instanceof Error ? err.stack : String(err),
        }),
      );
      return {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Something went wrong." },
      };
    }
  };
}
