import { faTrophy } from '@fortawesome/free-solid-svg-icons/faTrophy';

import { FontAwesomeIcon } from '../FontAwesomeIcon';

interface TrophyProps {
  class?: string;
}

export const Trophy = ({ class: classes }: TrophyProps) => <FontAwesomeIcon icon={faTrophy} class={classes} />;
