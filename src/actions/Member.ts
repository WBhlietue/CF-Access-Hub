import { defineAction } from "astro:actions";
import { z } from "astro/zod";
import CanWritePermission from "@/lib/Auth/CanWritePermission";
import { Fail, Unwrap } from "@/lib/Errors";
import AddMembers from "@/lib/Members/AddMembers";
import EditMembers from "@/lib/Members/EditMembers";
import RemoveMembers from "@/lib/Members/RemoveMembers";

export const Member = {
    Add: defineAction({
        input: z.object({
            projectID: z.string(),
            email: z.string(),
            roleID: z.string(),
            appID: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(
                await AddMembers(
                    input.projectID,
                    input.email,
                    input.roleID,
                    input.appID
                )
            );
        },
    }),
    Edit: defineAction({
        input: z.object({
            projectID: z.string(),
            email: z.string(),
            roleID: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(
                await EditMembers(input.projectID, input.email, input.roleID)
            );
        },
    }),
    Delete: defineAction({
        input: z.object({
            email: z.string(),
            projectID: z.string(),
            appID: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(
                await RemoveMembers(input.projectID, input.email, input.appID)
            );
        },
    }),
};
