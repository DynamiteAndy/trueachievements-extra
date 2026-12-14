// One achievement's guide from a guide site, as saved when the user visits the site's guide page
export type ImportedGuide = {
  // The achievement's title on the guide site, matched against the TrueAchievements achievement's
  title: string;
  // The achievement's description on the guide site (XboxAchievements, PlaystationTrophies, PSNProfiles), which tells
  // apart achievements sharing a title (a game's and its DLC's). None on Gamertag Nation, or a guide read by an older
  // version
  description?: string;
  // What it's worth there (XboxAchievements), which tells apart those sharing the description too. None on the other
  // sites (PlayStation's have the trophy's type), or a guide read by an older version
  gamerscore?: number;
  // The achievement's own page on the guide site
  href: string;
  // The guide's text as HTML, with links made absolute
  guide: string;
  // Who wrote it: the guide page's author (XboxAchievements, PlaystationTrophies; PSNProfiles with their profile), or
  // the member who posted it, with their profile (Gamertag Nation). None on a guide read by an older version
  author?: string;
  authorHref?: string;
  // Who else wrote it, with their profiles, where the guide page names several (PSNProfiles)
  coAuthors?: { name: string; href: string }[];
  // Its comments on the site (XboxAchievements, PlaystationTrophies), or its helpful and not helpful votes (Gamertag
  // Nation), as TrueAchievements' own solutions show theirs. None on a guide read by an older version
  comments?: number;
  votes?: { up: number; down: number };
};
