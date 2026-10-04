import type { Result } from "@/types";
import ExecuteQuery from "@/lib/Database/ExecuteQuery";

export default async function (
    id: string,
    name: string,
    description: string
): Promise<Result<null>> {
    const result = await ExecuteQuery(
        "update Project set name=?,description=? where projectID=?;",
        [name, description, id]
    );
    if (!result.success) {
        if (result.data == "UNIQUE constraint failed") {
            return { success: false, data: "Project name must be unique" };
        }
        return result;
    }
    if (result.data == 0) {
        return { success: false, data: "Project not found" };
    }
    return { success: true, data: null };
}
