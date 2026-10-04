import { defineAction } from "astro:actions";
import { z } from "astro/zod";
import CanWritePermission from "@/lib/Auth/CanWritePermission";
import { Fail, Unwrap } from "@/lib/Errors";
import AddRoles from "@/lib/Roles/AddRoles";
import RemoveRoles from "@/lib/Roles/RemoveRoles";
import EditRoles from "@/lib/Roles/EditRoles";

export const Roles = {
    Add: defineAction({
        input: z.object({
            projectID: z.string(),
            roleName: z.string(),
            permission: z.string().default(""),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(
                await AddRoles(input.projectID, input.roleName, input.permission)
            );
        },
    }),
    Delete: defineAction({
        input: z.object({
            roleID: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(await RemoveRoles(input.roleID));
        },
    }),
    Edit: defineAction({
        input: z.object({
            roleID: z.string(),
            roleName: z.string(),
            permission: z.string().default(""),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(
                await EditRoles(input.roleID, input.roleName, input.permission)
            );
        },
    }),
};
