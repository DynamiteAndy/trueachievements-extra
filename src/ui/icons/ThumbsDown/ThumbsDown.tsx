import { faThumbsDown } from '@fortawesome/free-solid-svg-icons/faThumbsDown';

import { FontAwesomeIcon } from '../FontAwesomeIcon';

interface ThumbsDownProps {
  class?: string;
}

export const ThumbsDown = ({ class: classes }: ThumbsDownProps) => (
  <FontAwesomeIcon icon={faThumbsDown} class={classes} />
);
