import type { AstroGlobal } from "astro";

export default async function <T>(
    astro: AstroGlobal,
    key: string,
    action: () => Promise<T>
): Promise<T> {
    if (astro.locals[key] !== undefined) return astro.locals[key] as T;
    const data = await action();
    astro.locals[key] = data as T;
    return data as T;
}
