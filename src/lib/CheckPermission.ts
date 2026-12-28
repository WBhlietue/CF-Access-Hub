import type { Result } from "@/types";
import ExecuteQuery from "./Database/ExecuteQuery";
import GetUsers from "./Users/GetUsers";
import { createRemoteJWKSet, decodeJwt, jwtVerify } from "jose";
import { env } from "cloudflare:workers";

const JWKS = createRemoteJWKSet(
    new URL(`https://${env.TEAM_DOMAIN}/cdn-cgi/access/certs`)
);
export default async function (
    jwt: string,
    projectID: string
): Promise<Result<any>> {
    if (process.env.NODE_ENV === "development") {
        return {
            success: true,
            data: {
                roleName: "Super Admin",
                permission: "*",
                username: env.SUPER_ADMIN_NAME,
                email: env.SUPER_ADMIN_EMAIL,
            },
        };
    }
    const audResult = await ExecuteQuery<string[]>(
        "select aud from Project where projectID=?;",
        [projectID]
    );
    if (!audResult.success) {
        return { success: false, data: "project not found" };
    }
    try {
        const tmp = decodeJwt(jwt);
        console.log("JWT aud:", JSON.stringify(tmp.aud));
        console.log("DB raw data:", JSON.stringify(audResult.data));
        console.log(
            "DB audience passed:",
            JSON.stringify(audResult.data[0]?.aud)
        );

        const userData = await jwtVerify(jwt, JWKS, {
            issuer: `https://${env.TEAM_DOMAIN}`,
            audience: audResult.data[0].aud,
        });
        const email = userData.payload.email as string;
        const user = await GetUsers(email);
        if (!user.success) {
            return user;
        }
        if (user.data.length === 0) {
            return { success: false, data: "nopermission" };
        }
        if (user.data[0].isSuperAdmin) {
            return {
                success: true,
                data: {
                    roleName: "Super Admin",
                    permission: "*",
                    username: user.data[0].name,
                    email: user.data[0].email,
                },
            };
        }

        const res = await ExecuteQuery<any[]>(
            `select ProjectRoles.roleName, ProjectRoles.permissions as permission, Users.name as username, Users.email as email
         from ProjectsMember
         inner join Users on ProjectsMember.userEmail=Users.email
         inner join ProjectRoles on ProjectsMember.roleID=ProjectRoles.roleID
         where ProjectsMember.userEmail=? and ProjectsMember.projectID=?;`,
            [email, projectID]
        );

        if (!res.success) {
            return res;
        }

        if (res.data.length === 0) {
            return { success: false, data: "nopermission" };
        }

        return { success: true, data: res.data[0] };
    } catch (e: any) {
        console.log("jwt error", e.message);

        return { success: false, data: e.message };
    }
}

