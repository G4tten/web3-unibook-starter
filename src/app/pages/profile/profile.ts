import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { FormField, FormRoot, form, maxLength } from '@angular/forms/signals';
import { MessageService } from 'primeng/api';
import { firstValueFrom } from 'rxjs';

import { MediaApiService } from '../../core/api/media-api.service';
import { Post } from '../../core/api/models/post.types';
import { extractHttpErrorMessage } from '../../core/http/extract-http-error-message';
import { PostCard } from '../../shared/post-card/post-card';
import { ProfileService } from './profile.service';

interface ProfileFormModel {
  bio: string;
}

@Component({
  selector: 'app-profile',
  imports: [FormField, FormRoot, NgOptimizedImage, PostCard],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile implements OnInit {
  private readonly profileService = inject(ProfileService);
  private readonly mediaApiService = inject(MediaApiService);
  private readonly messageService = inject(MessageService);

  protected readonly profile = this.profileService.profile;
  protected readonly posts = this.profileService.posts;
  protected readonly isLoading = this.profileService.isLoading;
  protected readonly error = this.profileService.error;
  protected readonly isEmpty = this.profileService.isEmpty;

  protected readonly isEditing = signal(false);
  protected readonly selectedAvatar = signal<File | null>(null);
  protected readonly avatarError = signal<string | null>(null);
  protected readonly uploading = signal(false);

  protected readonly model = signal<ProfileFormModel>({ bio: '' });

  protected readonly form = form(
    this.model,
    (profile) => {
      maxLength(profile.bio, 300, { message: 'La bio non può superare 300 caratteri.' });
    },
    {
      submission: {
        action: async () => {
          if (this.avatarError()) {
            return {
              kind: 'serverError',
              message: this.avatarError() ?? 'Seleziona un file immagine valido.',
            };
          }

          try {
            const file = this.selectedAvatar();
            let avatarUrl: string | undefined;

            if (file) {
              this.uploading.set(true);
              const uploaded = await firstValueFrom(this.mediaApiService.uploadAvatar(file));
              avatarUrl = uploaded.url;
            }

            await this.profileService.updateProfile({
              bio: this.model().bio,
              ...(avatarUrl !== undefined ? { avatarUrl } : {}),
            });

            this.selectedAvatar.set(null);
            this.isEditing.set(false);
            this.messageService.add({
              severity: 'success',
              summary: 'Profilo aggiornato',
              detail: 'Le modifiche sono state salvate.',
            });
            return;
          } catch (error: unknown) {
            return {
              kind: 'serverError',
              message: extractHttpErrorMessage(error, 'Impossibile salvare le modifiche.'),
            };
          } finally {
            this.uploading.set(false);
          }
        },
        onInvalid: (field) => {
          field().errorSummary()[0]?.fieldTree().focusBoundControl();
        },
      },
    },
  );

  constructor() {
    effect(() => {
      const user = this.profile();
      if (user) {
        this.model.set({ bio: user.bio ?? '' });
      }
    });
  }

  ngOnInit(): void {
    this.profileService.loadProfile();
  }

  protected reload(): void {
    this.profileService.loadProfile();
  }

  protected toggleEditing(): void {
    if (this.isEditing()) {
      const user = this.profile();
      this.model.set({ bio: user?.bio ?? '' });
      this.selectedAvatar.set(null);
      this.avatarError.set(null);
    }

    this.isEditing.update((editing) => !editing);
  }

  protected onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    if (!file) {
      this.selectedAvatar.set(null);
      this.avatarError.set(null);
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.selectedAvatar.set(null);
      this.avatarError.set('Seleziona un file immagine valido.');
      input.value = '';
      return;
    }

    const maxSizeBytes = 5 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      this.selectedAvatar.set(null);
      this.avatarError.set("L'immagine non può superare 5 MB.");
      input.value = '';
      return;
    }

    this.selectedAvatar.set(file);
    this.avatarError.set(null);
  }

  protected onPostDeleted(postId: string): void {
    this.profileService.removePost(postId);
  }

  protected onPostUpdated(post: Post): void {
    this.profileService.updatePost(post);
  }
}
