import { useUniqueId } from '@ta-x-ui';

interface TrueTrophiesIconProps {
  class?: string;
}

// TrueTrophies' logo: a blue disc with its two white, blue-edged "TT" bars
export const TrueTrophiesIcon = ({ class: classes }: TrueTrophiesIconProps) => {
  // Its gradients' ids, unique on the page, which can show the logo more than once
  const glow = useUniqueId('true-trophies-glow-svg');
  const shine = useUniqueId('true-trophies-shine-svg');

  return (
    <svg class={classes} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560" aria-hidden="true">
      <defs>
        <radialGradient id={glow} cx="279.696" cy="272.896" r="273.083" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#4EC6F2" />
          <stop offset=".358" stop-color="#4BC4F0" />
          <stop offset=".572" stop-color="#43BCEB" />
          <stop offset=".749" stop-color="#35AEE3" />
          <stop offset=".904" stop-color="#219BD6" />
          <stop offset="1" stop-color="#108BCC" />
        </radialGradient>
        <linearGradient id={shine} x1="280.683" x2="280.683" y1="476.472" y2="21.993" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#F9F9FC" stop-opacity="0" />
          <stop offset=".098" stop-color="#EAF4FA" stop-opacity=".1" />
          <stop offset=".306" stop-color="#D1EBF8" stop-opacity=".31" />
          <stop offset=".522" stop-color="#BEE5F6" stop-opacity=".52" />
          <stop offset=".748" stop-color="#B4E1F4" stop-opacity=".75" />
          <stop offset="1" stop-color="#B0E0F4" />
        </linearGradient>
      </defs>
      <path fill="#0167AC" d="M280 0C125.62 0 0 125.62 0 280s125.62 280 280 280 280-125.62 280-280S434.38 0 280 0z" />
      <path
        fill={`url(#${glow})`}
        opacity=".5"
        d="M280 553.95c-152.33 0-275.46-123.13-275.46-275.46S127.67 3.03 280 3.03s275.46 123.13 275.46 275.46S432.33 553.95 280 553.95z"
      />
      <path
        fill={`url(#${shine})`}
        opacity=".25"
        d="M280 22.7C137.73 22.7 22.7 137.73 22.7 280S137.73 478.27 280 478.27s257.3-56 257.3-198.27S422.27 22.7 280 22.7z"
      />
      <path fill="#FFFFFF" d="M205.84 425.3V224H89.3v-49.95H224c22.7 0 39.35 18.17 39.35 39.36V425.3z" />
      <path
        fill="#0167AC"
        d="M224 169.51c24.22 0 43.89 19.68 43.89 43.9v214.91H201.3V227.03H84.76v-57.52zm0 7.57H92.32v42.38h116.54v201.3h51.46V213.41c0-19.68-16.64-36.33-36.32-36.33z"
      />
      <path fill="#FFFFFF" d="M292.11 425.3V213.41c0-22.71 18.16-39.36 39.35-39.36h136.22V224H351.14v201.3z" />
      <path
        fill="#0167AC"
        d="M472.22 169.51v57.52H355.68v201.29h-66.6V213.41c0-24.22 19.68-43.9 43.89-43.9zm-7.57 7.57H332.97c-19.67 0-36.32 16.65-36.32 36.33v207.35h51.46v-201.3h116.54z"
      />
    </svg>
  );
};
