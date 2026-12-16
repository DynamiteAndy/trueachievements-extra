import { faComments } from '@fortawesome/free-solid-svg-icons/faComments';

import { FontAwesomeIcon } from '../FontAwesomeIcon';

interface CommentsProps {
  class?: string;
}

export const Comments = ({ class: classes }: CommentsProps) => <FontAwesomeIcon icon={faComments} class={classes} />;
