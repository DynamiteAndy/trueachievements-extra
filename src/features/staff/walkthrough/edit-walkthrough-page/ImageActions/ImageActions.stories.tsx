import { markStaffPage } from '@ta-x-storybook';
import { fn } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import styles from '../styles';

import { ImageActions } from './ImageActions';

// In an image's box as the selector puts it, on the staff pages' body class (where its styles apply)
const meta = {
  title: 'Staff/Walkthrough/Edit Walkthrough Page/ImageActions',
  component: ImageActions,
  render: (props) => (
    <div class="admin-page">
      <div class={styles.improvedImageSelector}>
        <div class="imageviewer">
          <div class="ivimage">
            <a href="#">
              <img src="https://www.trueachievements.com/customimages/thumbs/181800.jpg" alt="" />
            </a>
            <ImageActions {...props} />
          </div>
        </div>
      </div>
    </div>
  ),
  args: { name: 'Image 1', onInsertWithCaption: fn() },
  beforeEach: [markStaffPage]
} satisfies Meta<typeof ImageActions>;

export default meta;

type Story = StoryObj<typeof meta>;

// Someone else's upload: Insert with caption only
export const InsertOnly: Story = {};

// The gamer's own upload: Delete image too
export const WithDelete: Story = { args: { onDelete: fn() } };

// While its delete is under way: Delete image greyed out
export const Deleting: Story = { args: { onDelete: fn(), deleting: true } };
