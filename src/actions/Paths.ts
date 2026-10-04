import { defineAction } from "astro:actions";
import { z } from "astro/zod";
import CanWritePermission from "@/lib/Auth/CanWritePermission";
import { Fail, Unwrap } from "@/lib/Errors";
import AddPath from "@/lib/Cloudflare/access/path/AddPath";
import EditPath from "@/lib/Cloudflare/access/path/EditPath";
import DeletePath from "@/lib/Cloudflare/access/path/DeletePath";

const normalize = (path: string) => (path.startsWith("/") ? path : "/" + path);

export const Paths = {
    Add: defineAction({
        input: z.object({
            appID: z.string(),
            domain: z.string(),
            path: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(
                await AddPath(input.appID, input.domain + normalize(input.path))
            );
        },
    }),
    Edit: defineAction({
        input: z.object({
            appID: z.string(),
            current: z.string(),
            domain: z.string(),
            path: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(
                await EditPath(
                    input.appID,
                    input.current,
                    input.domain + normalize(input.path)
                )
            );
        },
    }),
    Delete: defineAction({
        input: z.object({
            appID: z.string(),
            path: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(await DeletePath(input.appID, input.path));
        },
    }),
};
