import type { ReviewScore as Score } from '../imported-review';

// The ring's circumference (its radius is 40)
const circumference = 251.3274;

// The number's size: the site's own (6 / 10, 100%), or smaller for a longer one (4.96 / 5), which would touch the ring
const fontSize = (text: string): number => (text.length > 6 ? 16 : 20);

// A score in TrueAchievements' own review ring (its official reviews' div.review-score), so the site's CSS styles it in
// both themes: the site's own number in the middle, never converted, and the ring filled by its share of the site's
// maximum
export const ReviewScore = ({ score }: { score: Score }) => (
  <div class="review-score">
    <svg class="progress-ring" width="95" height="95" role="img" aria-label={score.text}>
      <circle r="40" cx="47.5" cy="47.5" stroke-width="8" stroke="#eee" fill="none" />
      <circle
        r="40"
        cx="47.5"
        cy="47.5"
        style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%', strokeLinecap: 'round' }}
        stroke="#c1f800"
        fill="none"
        stroke-width="8"
        stroke-dasharray={circumference}
        stroke-dashoffset={Number((circumference * (1 - score.share)).toFixed(3))}
      />
      <text x="47.5" y="55" style={{ font: `${fontSize(score.text)}px sans-serif` }} text-anchor="middle">
        {score.text}
      </text>
    </svg>
  </div>
);
