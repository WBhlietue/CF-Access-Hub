import CanWritePermission from "@/lib/Auth/CanWritePermission";
import { Fail, Unwrap } from "@/lib/Errors";
import AddUser from "@/lib/Users/AddUser";
import EditUser from "@/lib/Users/EditUser";
import RemoveUser from "@/lib/Users/RemoveUser";
import { z } from "astro/zod";
import { defineAction } from "astro:actions";

export const User = {
    Add: defineAction({
        input: z.object({
            userName: z.string(),
            email: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(await AddUser(input.userName, input.email));
        },
    }),
    Edit: defineAction({
        input: z.object({
            userName: z.string(),
            email: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(await EditUser(input.email, input.userName));
        },
    }),
    Delete: defineAction({
        input: z.object({
            email: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(await RemoveUser(input.email));
        },
    }),
};
