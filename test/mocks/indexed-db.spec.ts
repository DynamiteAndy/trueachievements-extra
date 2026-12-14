import { IndexedDbService } from '@ta-x-storage';

import { clearScriptDatabase } from './indexed-db';

describe('test/mocks/indexed-db', () => {
  test('should empty every store in the script database, listed anywhere or not', async () => {
    const unlisted = new IndexedDbService<string>('trueachievements-extra', 'test-mocks-unlisted');
    const another = new IndexedDbService<string>('trueachievements-extra', 'test-mocks-another');
    await unlisted.set('key', 'a value');
    await another.set('key', 'another value');

    await clearScriptDatabase();

    expect(await unlisted.get('key')).toBeNull();
    expect(await another.get('key')).toBeNull();
  });

  // A test's work can still be running when it ends, e.g. a service adding its store, and the clear runs after it
  test('should let a service add its store while it clears, not block it', async () => {
    await new IndexedDbService<string>('trueachievements-extra', 'test-mocks-existing').set('key', 'a value');
    const open = indexedDB.open.bind(indexedDB);
    let upgrade: Promise<void> = Promise.resolve();
    vi.spyOn(indexedDB, 'open').mockImplementationOnce((name, version) => {
      const request = open(name, version);
      // Once the clear's connection is open, an upgrade asks it to close, as a service adding its store does
      request.addEventListener('success', () => {
        upgrade = new Promise((resolve, reject) => {
          const adding = open(name, request.result.version + 1);
          adding.onblocked = () => reject(new Error('blocked'));
          adding.onsuccess = () => resolve(adding.result.close());
          adding.onerror = () => reject(adding.error);
        });
      });

      return request;
    });

    await clearScriptDatabase();

    await expect(upgrade).resolves.toBeUndefined();
  });
});
