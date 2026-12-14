import { faStar } from '@fortawesome/free-solid-svg-icons/faStar';

import { FontAwesomeIcon } from '../FontAwesomeIcon';

interface StarProps {
  class?: string;
}

export const Star = ({ class: classes }: StarProps) => <FontAwesomeIcon icon={faStar} class={classes} />;
