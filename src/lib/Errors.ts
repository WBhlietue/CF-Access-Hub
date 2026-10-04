import { ActionError } from "astro:actions";

const RULES: any = [
    [/nopermission|permission denied/i, "FORBIDDEN"],
    [
        /signature|claim|jwt|jwks|malformed|expired|unauthorized|unauthenticated/i,
        "UNAUTHORIZED",
    ],
    [/not found|not in this app policy|no policy found/i, "NOT_FOUND"],
    [
        /already exist|must be unique|is used by|is a member of|still has|cannot be removed/i,
        "CONFLICT",
    ],
];

export function ErrorCode(message: string): any {
    for (const [pattern, code] of RULES) {
        if (pattern.test(message)) return code;
    }
    return "INTERNAL_SERVER_ERROR";
}

export function Fail(message: string): never {
    throw new ActionError({ code: ErrorCode(message), message });
}

export function Unwrap(result: any): any {
    if (!result.success) Fail(result.data);
    return result.data;
}

export function ErrorResponse(message: string): Response {
    const code = ErrorCode(message);
    return new Response(JSON.stringify({ code, message }), {
        status: ActionError.codeToStatus(code),
        headers: { "content-type": "application/json" },
    });
}
