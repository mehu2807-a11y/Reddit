export type RandomSource = () => number;

/** Deterministic 32-bit PRNG. The seed is coerced to uint32 exactly once per step. */
export function mulberry32(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function randomInt(random: RandomSource, min: number, max: number): number {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
    throw new RangeError('randomInt requires an inclusive integer range');
  }
  return min + Math.floor(random() * (max - min + 1));
}

export function pick<T>(random: RandomSource, values: readonly T[]): T {
  if (values.length === 0) {
    throw new RangeError('Cannot pick from an empty array');
  }
  return values[Math.floor(random() * values.length)];
}

export function shuffled<T>(random: RandomSource, values: readonly T[]): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}
