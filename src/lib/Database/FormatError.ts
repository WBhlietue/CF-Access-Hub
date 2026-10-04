export default function (message: string) {
    return (message.split(":")[1] ?? message).trim();
}
