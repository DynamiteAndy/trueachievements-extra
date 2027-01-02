import { classNames } from '@ta-x-lib';
import { AccordionStyles, ChevronDown, useCollapse, useUniqueId } from '@ta-x-ui';
import { useRef, useState } from 'preact/hooks';

import styles from '../styles';

import type { ReviewSubScore } from '../imported-review';

// One bar: its name, the bar, its number. Where the review says something about it, the name is a button opening that
// text below the bar, so it reaches the keyboard, touch and screen readers alike (closed to start with, as an
// accordion is)
const ScoreBar = ({ label, score, text }: ReviewSubScore) => {
  const [expanded, setExpanded] = useState(false);
  const content = useRef<HTMLParagraphElement>(null);
  const textId = useUniqueId('ta-x-score-bar-text');
  useCollapse(content, expanded);

  return (
    <li>
      {text ? (
        <button
          type="button"
          class={classNames(AccordionStyles.accordion, styles.scoreBarName, expanded && 'expanded')}
          aria-expanded={expanded}
          aria-controls={textId}
          onClick={() => setExpanded((current) => !current)}
        >
          <span>{label}</span>
          <ChevronDown />
        </button>
      ) : (
        <span>{label}</span>
      )}
      <span role="presentation">
        <span style={{ width: `${score.share * 100}%` }} />
      </span>
      <span>{score.text}</span>
      {text && (
        <p
          ref={content}
          id={textId}
          class={classNames(AccordionStyles.accordionContent, styles.scoreBarText)}
          // Closed to start with; useCollapse animates changes and removes the cap once open
          style={{ maxHeight: '0px' }}
        >
          {text}
        </p>
      )}
    </li>
  );
};

// A staff review's sub-scores (Audio, Visuals…) or a players' ratings breakdown (5 stars…) as bars in the ring's
// colours, each with its own number, and what the review says about it under it once its name is clicked
export const ScoreBars = ({ subScores }: { subScores: ReviewSubScore[] }) => (
  <ul class={styles.scoreBars}>
    {subScores.map((subScore) => (
      <ScoreBar key={subScore.label} {...subScore} />
    ))}
  </ul>
);
