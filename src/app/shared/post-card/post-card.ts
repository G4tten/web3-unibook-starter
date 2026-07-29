import { DatePipe, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';
import { PostsApiService } from '../../core/api/posts-api.service';
import { Post } from '../../core/api/models/post.types';
import { extractHttpErrorMessage } from '../../core/http/extract-http-error-message';
import { ExpandableImage } from '../expandable-image/expandable-image';

@Component({
  selector: 'app-post-card',
  imports: [NgOptimizedImage, DatePipe, ExpandableImage],
  templateUrl: './post-card.html',
  styleUrl: './post-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostCard {
  private readonly authService = inject(AuthService);
  private readonly postsApiService = inject(PostsApiService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  readonly post = input.required<Post>();
  readonly deleted = output<string>();
  readonly updated = output<Post>();

  protected readonly deleting = signal(false);
  protected readonly liking = signal(false);
  protected readonly canDelete = computed(
    () => this.post().author.id === this.authService.currentUser()?.id,
  );

  protected async toggleLike(): Promise<void> {
    if (this.liking()) {
      return;
    }

    const current = this.post();
    const optimistic: Post = {
      ...current,
      isLiked: !current.isLiked,
      likesCount: current.likesCount + (current.isLiked ? -1 : 1),
    };

    this.liking.set(true);
    this.updated.emit(optimistic);

    try {
      if (current.isLiked) {
        await firstValueFrom(this.postsApiService.unlike(current.id));
      } else {
        await firstValueFrom(this.postsApiService.like(current.id));
      }
    } catch (error: unknown) {
      this.updated.emit(current);
      this.messageService.add({
        severity: 'error',
        summary: 'Operazione non riuscita',
        detail: extractHttpErrorMessage(error, 'Impossibile aggiornare il like.'),
      });
    } finally {
      this.liking.set(false);
    }
  }

  protected confirmDelete(): void {
    this.confirmationService.confirm({
      header: 'Elimina post',
      message: 'Sei sicuro di voler eliminare questo post? L’azione non è reversibile.',
      acceptLabel: 'Elimina',
      rejectLabel: 'Annulla',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: () => void this.deletePost(),
    });
  }

  private async deletePost(): Promise<void> {
    const postId = this.post().id;
    this.deleting.set(true);

    try {
      await firstValueFrom(this.postsApiService.remove(postId));
      this.deleted.emit(postId);
      this.messageService.add({
        severity: 'success',
        summary: 'Post eliminato',
        detail: 'Il post è stato rimosso.',
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'Eliminazione non riuscita',
        detail: extractHttpErrorMessage(error, 'Impossibile eliminare il post.'),
      });
    } finally {
      this.deleting.set(false);
    }
  }
}
