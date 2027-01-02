import { callAll, yieldToPage } from '@ta-x-lib';
import { addClasses, type PlacedPart, portalPlace } from '@ta-x-page';

import { groupedParts } from './achievement-groups';
import { AchievementLeaderboardLink } from './AchievementLeaderboardLink';
import styles from './styles';

// Rows linked per task: a long list linked in one go is a long task, so the page waits for input and paint in
// between
export const rowsPerTask = 100;

interface LinkedAchievement {
  link: Omit<PlacedPart, 'key'>;
  giveClassBack: () => void;
}

// One achievement's link and where it goes, or null for a row without a bar or a title that's a link
const linkToLeaderboard = (achievement: HTMLElement): LinkedAchievement | null => {
  const title = achievement.querySelector<HTMLAnchorElement>('a.title[href]');
  const progress = achievement.querySelector<HTMLDivElement>('.progress-bar');

  if (!title || !progress) {
    return null;
  }

  // Both the bar and its link carry it: the CSS shows one or the other by screen width
  const giveClassBack = addClasses(progress, styles.achievementLeaderboardLinks);

  return {
    link: {
      part: (
        <AchievementLeaderboardLink
          progress={progress}
          href={`${new URL(title.href).pathname}/gamers`}
          achievement={title.textContent.trim()}
        />
      ),
      place: portalPlace(achievement, progress.nextElementSibling)
    },
    giveClassBack
  };
};

// Each achievement's progress bar links to its leaderboard: a copy of the bar as a link goes right after it. Started
// once the list is parsed (the achievements, challenges and DLC entry points), a task of its own per `rowsPerTask` rows.
// Applied live (whileSetting): `aborted` says it was turned off meanwhile, so the rows left aren't linked. The function
// returned takes the links away
export const addAchievementLeaderboardLink = async (aborted?: AbortSignal): Promise<() => void> => {
  const achievements = [...document.querySelectorAll<HTMLElement>('main ul.ach-panels li:not(.heading)')];
  const links = groupedParts('leaderboard-links');
  const cleanups: (() => void)[] = [];

  for (let start = 0; start < achievements.length; start += rowsPerTask) {
    await yieldToPage();
    if (aborted?.aborted) {
      break;
    }

    achievements.slice(start, start + rowsPerTask).forEach((achievement, index) => {
      const list = achievement.closest('ul.ach-panels');
      const linked = list && linkToLeaderboard(achievement);
      if (!linked) {
        return;
      }

      links.add(list, { key: start + index, ...linked.link });
      cleanups.push(linked.giveClassBack);
    });
    links.show();
  }

  return () => {
    links.clear();
    callAll(cleanups);
  };
};
