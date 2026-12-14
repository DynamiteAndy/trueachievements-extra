import styles from '../styles';

interface ImageActionsProps {
  // The image's name, for the buttons' labels
  name: string;
  // Inserts the image with its name as the caption
  onInsertWithCaption: () => void;
  // Deletes the image; none when the site doesn't offer it (not the gamer's own upload)
  onDelete?: () => void;
  // A delete of it is under way: both buttons are greyed out and do nothing, as the image is going. Marked rather than
  // disabled, so the focus stays on them
  deleting?: boolean;
}

// The upload window's buttons on an image, in its top right corner as that window draws them, with the site's icons:
// Insert with caption, and Delete image where the site offers it
export const ImageActions = ({ name, onInsertWithCaption, onDelete, deleting = false }: ImageActionsProps) => (
  <div class={styles.improvedImageSelectorActions}>
    <button
      type="button"
      title="Insert with caption"
      aria-label={`Insert ${name} with caption`}
      aria-disabled={deleting || undefined}
      onClick={deleting ? undefined : onInsertWithCaption}
    >
      <img src="/images/icons/inchat.png" alt="" />
    </button>
    {onDelete && (
      <button
        type="button"
        title="Delete image"
        aria-label={`Delete ${name}`}
        aria-disabled={deleting || undefined}
        onClick={deleting ? undefined : onDelete}
      >
        <img src="/images/icons/cancel.png" alt="" />
      </button>
    )}
  </div>
);
