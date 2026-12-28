import { saveSetting } from '@ta-x-storage';
import { settingId } from '@ta-x-ui';

import { skinTones } from '../skin-tones';
import styles from '../styles';

// The settings menu's row of skin tones, under More Emojis: a thumb in each, over the box that shows its emojis in the
// picker
export const SkinTones = () => (
  <div class={styles.skinTones} role="group" aria-label="Emoji skin tones">
    {skinTones.map(({ name, modifier, setting }) => {
      const id = settingId(setting);

      return (
        <label key={id} for={id} title={name}>
          <span aria-hidden="true">👍{modifier}</span>
          <input
            type="checkbox"
            id={id}
            name={id}
            aria-label={name}
            checked={setting.value}
            onChange={(event) => saveSetting(setting, event.currentTarget.checked)}
          />
        </label>
      );
    })}
  </div>
);
