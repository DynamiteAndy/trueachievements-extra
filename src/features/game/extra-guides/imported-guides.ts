import { IndexedDbService } from '@ta-x-storage';

import { handedOverPages, linkedGuidePages, pageKey } from '../shared';

import { forgetPickedGuides } from './picked-guides';

import type { ImportedGuide } from './imported-guide';

// Guides read from a guide site's own page (sites that block background requests, e.g. XboxAchievements' Cloudflare
// challenge), handed over to TrueAchievements as the shared hand-over describes
export const importedGuides = new IndexedDbService<ImportedGuide[]>('trueachievements-extra', 'imported-guides');

const guides = handedOverPages<ImportedGuide[]>({
  prefix: 'importedGuides:',
  store: importedGuides,
  isValid: (value): value is ImportedGuide[] => Array.isArray(value),
  expected: 'a list of guides',
  noun: 'guides',
  logArea: 'import-guides'
});

// A guide page's guides are kept under its address, however it was written (pageKey)
export const importedGuidesKey = pageKey;

// On the guide site: hand the page's guides over to TrueAchievements
export const handOverImportedGuides = guides.handOver;

// On TrueAchievements: move every guide page's handed over guides into IndexedDB
export const takeAllHandedOverGuides = guides.takeAll;

// The guides read from a guide page when the user last visited it, or null if they haven't
export const getImportedGuides = guides.get;

// Opens the guide page in a background tab, where our script reads its guides, then stores them and closes the tab
export const importGuidesFrom = guides.importFrom;

// Forgets one guide page's stored guides, however its address was written
export const forgetImportedGuides = guides.forget;

// Forgets the stored guides and the picks of every guide page no game links: a guide page's guides are kept whenever the
// user visits it, linked or not, and a page unlinked on the Reviews tab keeps both. The links are read last, so a page
// linked meanwhile keeps its guides
export const forgetUnlinkedGuidePages = async (): Promise<void> => {
  const stored = await importedGuides.keys();
  const linked = linkedGuidePages();
  const unlinked = stored.filter((key) => !linked.has(key));

  unlinked.forEach(forgetPickedGuides);
  await Promise.all(unlinked.map((key) => importedGuides.delete(key)));
};
