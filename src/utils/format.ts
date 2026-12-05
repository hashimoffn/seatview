export const formatAZN = (value: number) => `${value.toLocaleString('az-AZ')} AZN`;

export const formatMeters = (value: number) => `${value.toFixed(value < 10 ? 1 : 0)} m`;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
