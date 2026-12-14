import { faCalendar } from '@fortawesome/free-solid-svg-icons/faCalendar';

import { FontAwesomeIcon } from '../FontAwesomeIcon';

interface CalendarProps {
  class?: string;
}

export const Calendar = ({ class: classes }: CalendarProps) => <FontAwesomeIcon icon={faCalendar} class={classes} />;
