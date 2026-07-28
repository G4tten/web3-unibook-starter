import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Post } from '../../core/api/models/post.types';
import { ExpandableImage } from '../expandable-image/expandable-image';

@Component({
  selector: 'app-post-card',
  imports: [ExpandableImage],
  templateUrl: './post-card.html',
  styleUrl: './post-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostCard {
  readonly post = input.required<Post>();
}
