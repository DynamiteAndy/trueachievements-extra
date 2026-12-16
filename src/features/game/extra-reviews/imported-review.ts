// A score as the site gives it: its own text (100%, 4.96 / 5), and its share of the site's maximum (from 0 to 1), which
// fills its ring
export type ReviewScore = { text: string; share: number };

// One of a staff review's sub-scores (Audio, Visuals…), with what the review says about it; or one of a players'
// ratings breakdown's rows (5 stars…), with no text
// A site's members' rating of the game, and how many rated it
export type CommunityRating = { score: ReviewScore; ratings: number };

export type ReviewSubScore = { label: string; score: ReviewScore; text?: string };

// A staff review (XboxAchievements, PlaystationTrophies): its text as HTML, cleaned as guides are, and its score box.
// An old review has no verdict or sub-scores, and only its overall score
export type StaffReview = {
  kind: 'staff';
  author: string;
  // The author's page on the site (none on a page read by an older version)
  authorHref?: string;
  date: string;
  verdict: string;
  score: ReviewScore | null;
  // The site's members' rating, from its side column (none on a page read by an older version, or with no ratings)
  community?: CommunityRating;
  subScores: ReviewSubScore[];
  html: string;
};

// One player's review as the site's list shows it: its text shortened, so it links to the whole review
export type PlayerReview = {
  author: string;
  // The player's profile on the site (none on a page read by an older version)
  authorHref?: string;
  date: string;
  rating: ReviewScore | null;
  text: string;
  href: string;
  // Its votes and comments on the site, as a TrueAchievements review shows its own (none on a page read by an older
  // version)
  votes?: ReviewVotes;
};

export type ReviewVotes = { up: number; down: number; comments: number };

// The players' reviews (Gamertag Nation): their average and how many rated the game, the share of ratings at each
// star (none on a page read by an older version), and the reviews written
export type PlayerReviews = {
  kind: 'players';
  average: ReviewScore | null;
  ratings: number;
  breakdown?: ReviewSubScore[];
  reviews: PlayerReview[];
};

// What a review page held when it was read: a review, or nothing at that address (a 404, or a game the site doesn't
// know), and when it was read
export type ImportedReview = (StaffReview | PlayerReviews | { kind: 'not-found' }) & { readAt: number };
