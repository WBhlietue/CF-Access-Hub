export default async function (locals: App.Locals): Promise<boolean> {
    return ["*", "write"].includes(locals.user.permissions);
}
