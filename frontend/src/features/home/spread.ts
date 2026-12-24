// A number from 0 to 1 that looks random. Multiples of an irrational number spread evenly, and they are the same on the
// server and in the browser, which Math.random() is not.
export const spread = (index: number, irrational: number) => (index * irrational) % 1;
