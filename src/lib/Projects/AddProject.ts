import type { Result } from "@/types";
import ExecuteQuery from "@/lib/Database/ExecuteQuery";
import { Project } from "@/lib/Database/Schema";
import CreateApp from "../Cloudflare/access/CreateApp";
import DeleteApp from "../Cloudflare/access/DeleteApp";

export default async function (
    id: string,
    name: string,
    description: string
): Promise<Result<null>> {
    const app = await CreateApp(id);
    if (!app.success) return app;

    const result = await ExecuteQuery((db) =>
        db.insert(Project).values({
            projectID: id,
            name,
            description,
            appID: app.data.id,
            aud: app.data.aud,
        })
    );
    if (result.success) return { success: true, data: null };

    const rollback = await DeleteApp(app.data.id);
    if (!rollback.success) return rollback;
    if (result.data == "UNIQUE constraint failed") {
        return { success: false, data: "Project name must be unique" };
    }
    return result;
}
