import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { MessageService } from 'primeng/api';
import { map } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { Post } from '../../core/api/models/post.types';
import { extractHttpErrorMessage } from '../../core/http/extract-http-error-message';
import { PostCard } from '../../shared/post-card/post-card';
import { PublicProfileService } from './public-profile.service';

@Component({
  selector: 'app-public-profile',
  imports: [NgOptimizedImage, PostCard],
  templateUrl: './public-profile.html',
  styleUrl: './public-profile.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicProfile {
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly publicProfileService = inject(PublicProfileService);
  private readonly messageService = inject(MessageService);

  protected readonly profile = this.publicProfileService.profile;
  protected readonly posts = this.publicProfileService.posts;
  protected readonly isLoading = this.publicProfileService.isLoading;
  protected readonly error = this.publicProfileService.error;
  protected readonly isEmpty = this.publicProfileService.isEmpty;
  protected readonly isFollowPending = this.publicProfileService.isFollowPending;

  protected readonly userId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id') ?? '')),
    { initialValue: this.route.snapshot.paramMap.get('id') ?? '' },
  );

  protected readonly isOwnProfile = computed(
    () => !!this.profile() && this.authService.currentUser()?.id === this.profile()?.id,
  );

  constructor() {
    effect(() => {
      const id = this.userId();
      if (id) {
        this.publicProfileService.load(id);
      }
    });
  }

  protected reload(): void {
    const id = this.userId();
    if (id) {
      this.publicProfileService.load(id);
    }
  }

  protected onPostDeleted(postId: string): void {
    this.publicProfileService.removePost(postId);
  }

  protected onPostUpdated(post: Post): void {
    this.publicProfileService.updatePost(post);
  }

  protected async onToggleFollow(): Promise<void> {
    try {
      await this.publicProfileService.toggleFollow();
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'Operazione non riuscita',
        detail: extractHttpErrorMessage(error, 'Impossibile aggiornare lo stato di follow.'),
      });
    }
  }
}
