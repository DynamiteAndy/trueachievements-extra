import { faThumbsUp } from '@fortawesome/free-solid-svg-icons/faThumbsUp';

import { FontAwesomeIcon } from '../FontAwesomeIcon';

interface ThumbsUpProps {
  class?: string;
}

export const ThumbsUp = ({ class: classes }: ThumbsUpProps) => <FontAwesomeIcon icon={faThumbsUp} class={classes} />;
