const counter = {
    value: 0,
    randomData: Math.random().toString(36).substring(2, 15),
};

export default function(prefix: string = "default"): string {
    return `${prefix}-${counter.randomData}-${counter.value++}`;
}
