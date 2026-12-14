// The browser's locks, which happy-dom has none of: one holder of a name at a time, in the order they asked. All the
// shopping cart needs of them, its tabs being one page here
const queues = new Map<string, Promise<unknown>>();

const request = async <T>(name: string, held: () => Promise<T>): Promise<T> => {
  const turn = (queues.get(name) ?? Promise.resolve()).then(held);
  queues.set(
    name,
    turn.catch(() => undefined)
  );

  return turn;
};

Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true });

beforeEach(() => queues.clear());
