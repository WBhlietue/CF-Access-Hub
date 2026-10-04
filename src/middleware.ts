import { defineMiddleware } from "astro:middleware";
import { env } from "cloudflare:workers";
import ProjectExist from "./lib/Projects/ProjectExist";
import CheckPermission from "./lib/CheckPermission";
import type { Project } from "@/types";
import { decodeJwt } from "jose";
import { ErrorResponse } from "./lib/Errors";


export const onRequest = defineMiddleware(async (context, next) => {
    let sign = context.request.headers.get("Cf-Access-Jwt-Assertion") || "";
    const permission = await CheckPermission(sign, env.PROJECT_ID);
    if (!permission.success) {
        return ErrorResponse(permission.data);
    }
    const pathName = context.url.pathname;
    const slug = context.params.slug;
    if (pathName.startsWith("/projects") && slug) {
        const res = await ProjectExist(slug);
        const project: Project | null = res.success ? res.data[0] : null;

        if (!project) {
            return ErrorResponse("Project not found");
        }

        context.locals.projectID = project.projectID;
        context.locals.appID = project.appID;
    }

    context.locals.user = {
        name: permission.data.username,
        email: permission.data.email,
        permissions: permission.data.permission,
    };

    return next();
});

