import { faTriangleExclamation } from '@fortawesome/free-solid-svg-icons/faTriangleExclamation';

import { FontAwesomeIcon } from '../FontAwesomeIcon';

interface WarningProps {
  class?: string;
}

export const Warning = ({ class: classes }: WarningProps) => (
  <FontAwesomeIcon icon={faTriangleExclamation} class={classes} />
);
