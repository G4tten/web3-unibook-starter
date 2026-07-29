import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { MessageService } from 'primeng/api';
import { firstValueFrom } from 'rxjs';

import { MediaApiService } from '../../../core/api/media-api.service';
import { PostsApiService } from '../../../core/api/posts-api.service';
import { extractHttpErrorMessage } from '../../../core/http/extract-http-error-message';
import { FeedService } from '../feed.service';

interface CreatePostFormModel {
  text: string;
}

const MAX_TEXT_LENGTH = 500;

@Component({
  selector: 'app-create-post',
  imports: [FormField, FormRoot],
  templateUrl: './create-post.html',
  styleUrl: './create-post.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreatePost {
  private readonly mediaApiService = inject(MediaApiService);
  private readonly postsApiService = inject(PostsApiService);
  private readonly feedService = inject(FeedService);
  private readonly messageService = inject(MessageService);

  protected readonly maxTextLength = MAX_TEXT_LENGTH;

  protected readonly model = signal<CreatePostFormModel>({ text: '' });
  protected readonly selectedImage = signal<File | null>(null);
  protected readonly imageError = signal<string | null>(null);
  protected readonly uploading = signal(false);

  protected readonly textLength = computed(() => this.model().text.length);

  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  protected readonly form = form(
    this.model,
    (post) => {
      required(post.text, { message: 'Inserisci il testo del post.' });
      maxLength(post.text, MAX_TEXT_LENGTH, {
        message: `Il testo non può superare ${MAX_TEXT_LENGTH} caratteri.`,
      });
    },
    {
      submission: {
        action: async () => {
          if (this.imageError()) {
            return {
              kind: 'serverError',
              message: this.imageError() ?? 'Seleziona un file immagine valido.',
            };
          }

          try {
            const file = this.selectedImage();
            let imageUrl: string | null = null;

            if (file) {
              this.uploading.set(true);
              const uploaded = await firstValueFrom(this.mediaApiService.uploadPostImage(file));
              imageUrl = uploaded.url;
            }

            const created = await firstValueFrom(
              this.postsApiService.create({ text: this.model().text, imageUrl }),
            );

            this.feedService.addPost(created);
            this.form().reset({ text: '' });
            this.selectedImage.set(null);
            this.imageError.set(null);
            this.resetFileInput();

            this.messageService.add({
              severity: 'success',
              summary: 'Post pubblicato',
              detail: 'Il tuo post è ora visibile nel feed.',
            });
            return;
          } catch (error: unknown) {
            return {
              kind: 'serverError',
              message: extractHttpErrorMessage(error, 'Impossibile pubblicare il post.'),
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

  protected onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    if (!file) {
      this.selectedImage.set(null);
      this.imageError.set(null);
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.selectedImage.set(null);
      this.imageError.set('Seleziona un file immagine valido.');
      input.value = '';
      return;
    }

    const maxSizeBytes = 5 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      this.selectedImage.set(null);
      this.imageError.set("L'immagine non può superare 5 MB.");
      input.value = '';
      return;
    }

    this.selectedImage.set(file);
    this.imageError.set(null);
  }

  private resetFileInput(): void {
    const input = this.fileInput()?.nativeElement;
    if (input) {
      input.value = '';
    }
  }
}
