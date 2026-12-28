export default function (message: string) {
    if (message.includes("UNIQUE constraint failed")) {
        return "UNIQUE constraint failed";
    }
    return (message.split(":")[1] ?? message).trim();
}
