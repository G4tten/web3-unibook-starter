import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom, EMPTY, forkJoin, of } from 'rxjs';
import { catchError, finalize, switchMap } from 'rxjs/operators';

import { UsersApiService } from '../../core/api/users-api.service';
import { Post } from '../../core/api/models/post.types';
import { UpdateProfileRequest, UserPrivate } from '../../core/api/models/user.types';
import { extractHttpErrorMessage } from '../../core/http/extract-http-error-message';
import { sortPostsByDateDesc } from '../../core/api/sort-posts';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly usersApiService = inject(UsersApiService);
  private readonly profileState = signal<UserPrivate | null>(null);
  private readonly postsState = signal<Post[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly profile = this.profileState.asReadonly();
  readonly posts = this.postsState.asReadonly();
  readonly isLoading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly isEmpty = computed(
    () => !this.isLoading() && this.error() === null && this.profileState() === null,
  );

  loadProfile(): void {
    this.loadingState.set(true);
    this.errorState.set(null);

    this.usersApiService
      .getMe()
      .pipe(
        switchMap((user) =>
          forkJoin({ profile: of(user), posts: this.usersApiService.getPosts(user.id) }),
        ),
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

  async updateProfile(payload: UpdateProfileRequest): Promise<void> {
    const updated = await firstValueFrom(this.usersApiService.updateMe(payload));
    this.profileState.set(updated);
  }

  removePost(postId: string): void {
    this.postsState.update((posts) => posts.filter((post) => post.id !== postId));
  }

  updatePost(post: Post): void {
    this.postsState.update((posts) => posts.map((p) => (p.id === post.id ? post : p)));
  }
}
