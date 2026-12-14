// An imported guide or review as a story shows it: under its site's name, as the script shows one whose page names no
// author. The saved page keeps its author, for the reader's specs
export const underSiteName = <Copied extends { author?: string; authorHref?: string }>(copied: Copied): Copied => ({
  ...copied,
  author: '',
  authorHref: undefined,
  // A guide's alone: PSNProfiles names everyone who wrote one
  coAuthors: undefined
});
