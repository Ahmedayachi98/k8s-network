/** The four places of the canary slider: how many of 100 requests go to web v1 and to web v2. */
export const splits: [number, number][] = [[100, 0], [90, 10], [50, 50], [0, 100]];
export const splitText = ([v1, v2]: [number, number]) => `${v1}% to web v1, ${v2}% to web v2`;
