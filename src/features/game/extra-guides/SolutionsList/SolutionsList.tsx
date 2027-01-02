import styles from '../styles';

// The site's solutions heading and list, as it lays them out (#oSolutions), for an achievement that has none yet. Ours,
// so capture mode keeps the site's rules for them (capture.ts)
export const SolutionsList = ({ title }: { title: string }) => (
  <>
    <h2 id="oSolutions" class={`block topmargin ${styles.solutionsHeading}`}>
      How to unlock the {title} achievement
    </h2>
    <ul class={`posts ${styles.solutionsList}`} />
  </>
);
