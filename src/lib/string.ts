export const toInt = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === 'string') {
    const parsedValue = Number.parseInt(value.replace(/,/g, ''), 10);

    return !Number.isNaN(parsedValue) ? parsedValue : null;
  }

  return value;
};

// A count with its noun, plural unless the count is 1: counted(2, 'guide') is '2 guides'
export const counted = (count: number, noun: string, plural = `${noun}s`): string =>
  `${count} ${count === 1 ? noun : plural}`;

// The noun alone, plural unless the count is 1
export const plural = (count: number, noun: string, plural = `${noun}s`): string => (count === 1 ? noun : plural);

// Joins class names, leaving out empty ones
export const classNames = (...names: (string | false | null | undefined)[]): string => names.filter(Boolean).join(' ');
