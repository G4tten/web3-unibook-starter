import { computed, inject, Injectable, signal } from '@angular/core';
import { EMPTY, firstValueFrom, forkJoin } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';

import { UsersApiService } from '../../core/api/users-api.service';
import { Post } from '../../core/api/models/post.types';
import { UserPublic } from '../../core/api/models/user.types';
import { extractHttpErrorMessage } from '../../core/http/extract-http-error-message';
import { sortPostsByDateDesc } from '../../core/api/sort-posts';

@Injectable({ providedIn: 'root' })
export class PublicProfileService {
  private readonly usersApiService = inject(UsersApiService);
  private readonly profileState = signal<UserPublic | null>(null);
  private readonly postsState = signal<Post[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private readonly followPendingState = signal(false);

  readonly profile = this.profileState.asReadonly();
  readonly posts = this.postsState.asReadonly();
  readonly isLoading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly isFollowPending = this.followPendingState.asReadonly();
  readonly isEmpty = computed(
    () => !this.isLoading() && this.error() === null && this.profileState() === null,
  );

  load(userId: string): void {
    this.loadingState.set(true);
    this.errorState.set(null);
    this.profileState.set(null);
    this.postsState.set([]);

    forkJoin({
      profile: this.usersApiService.getById(userId),
      posts: this.usersApiService.getPosts(userId),
    })
      .pipe(
        catchError((error: unknown) => {
          this.errorState.set(extractHttpErrorMessage(error, 'Impossibile caricare il profilo.'));
          return EMPTY;
        }),
        finalize(() => {
          this.loadingState.set(false);
        }),
      )
      .subscribe(({ profile, posts }) => {
        this.profileState.set(profile);
        this.postsState.set(sortPostsByDateDesc(posts));
      });
  }

  removePost(postId: string): void {
    this.postsState.update((posts) => posts.filter((post) => post.id !== postId));
  }

  updatePost(post: Post): void {
    this.postsState.update((posts) => posts.map((p) => (p.id === post.id ? post : p)));
  }

  async toggleFollow(): Promise<void> {
    const current = this.profileState();
    if (!current || this.followPendingState()) {
      return;
    }

    const wasFollowing = current.isFollowing;
    this.profileState.set({
      ...current,
      isFollowing: !wasFollowing,
      followersCount: current.followersCount + (wasFollowing ? -1 : 1),
    });
    this.followPendingState.set(true);

    try {
      if (wasFollowing) {
        await firstValueFrom(this.usersApiService.unfollow(current.id));
      } else {
        await firstValueFrom(this.usersApiService.follow(current.id));
      }
    } catch (error: unknown) {
      this.profileState.set(current);
      throw error;
    } finally {
      this.followPendingState.set(false);
    }
  }
}
