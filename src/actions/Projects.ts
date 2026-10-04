import CanWritePermission from "@/lib/Auth/CanWritePermission";
import { Fail, Unwrap } from "@/lib/Errors";
import AddProject from "@/lib/Projects/AddProject";
import EditProject from "@/lib/Projects/EditProject";
import RemoveProject from "@/lib/Projects/RemoveProject";
import { z } from "astro/zod";
import { defineAction } from "astro:actions";

export const Project = {
    Add: defineAction({
        input: z.object({
            projectID: z.string(),
            projectName: z.string(),
            projectDescription: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(
                await AddProject(
                    input.projectID,
                    input.projectName,
                    input.projectDescription
                )
            );
        },
    }),
    Delete: defineAction({
        input: z.object({
            projectID: z.string(),
            appID: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(await RemoveProject(input.projectID, input.appID));
        },
    }),
    Edit: defineAction({
        input: z.object({
            projectID: z.string(),
            projectName: z.string(),
            projectDescription: z.string(),
        }),
        handler: async (input, ctx) => {
            if (!(await CanWritePermission(ctx.locals))) Fail("Permission Denied");

            return Unwrap(
                await EditProject(
                    input.projectID,
                    input.projectName,
                    input.projectDescription
                )
            );
        },
    }),
};
