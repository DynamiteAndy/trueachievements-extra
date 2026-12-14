interface TrueAchievementsIconProps {
  class?: string;
}

// TrueAchievements' logo: a black disc holding a ring cut into quarters, the top left one lime, around "ta" drawn as rounded strokes.
// The disc and its margin match the site's own emblem (ring 20.5 of 23.9), so it reads on both themes
export const TrueAchievementsIcon = ({ class: classes }: TrueAchievementsIconProps) => (
  <svg class={classes} xmlns="http://www.w3.org/2000/svg" viewBox="-37.1 -37.1 521.2 521.2" aria-hidden="true">
    <circle cx="223.5" cy="223.5" r="260.6" fill="#000" />
    <path fill="#C1F800" d="M1.7 196A223.5 223.5 0 0 1 196 1.7v30.8A193 193 0 0 0 32.5 196z" />
    <path
      fill="#6E6C6C"
      d="M251 1.7A223.5 223.5 0 0 1 445.3 196h-30.8A193 193 0 0 0 251 32.5zM445.3 251A223.5 223.5 0 0 1 251 445.3v-30.8A193 193 0 0 0 414.5 251zM196 445.3A223.5 223.5 0 0 1 1.7 251h30.8A193 193 0 0 0 196 414.5z"
    />
    <path
      fill="none"
      stroke="#D1D1D1"
      stroke-width="17.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      d="M106.4 138.8v17.7a30 30 0 0 0 30 30h27.5M106.4 211.8v66.5a30 30 0 0 0 30 30h38M246.1 185.3h64.4a30.1 30.1 0 0 1 0 60.2h-37a30.9 30.9 0 0 0 0 61.8h35.1a30 30 0 0 0 30-30"
    />
  </svg>
);
