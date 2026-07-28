import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import { ConfirmationService, MessageService } from 'primeng/api';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

import { routes } from './app.routes';
import { apiInterceptor } from './core/http/api.interceptor';
import { authRefreshInterceptor } from './core/http/auth-refresh.interceptor';

// "TheTerminal" theme (design system codename "Protocollo Chimera"): sharp corners,
// electric-violet accent. The app is dark-only, so `:root { color-scheme: dark }`
// (see styles.css) is what actually activates Aura's dark tokens everywhere else.
const TheTerminalPreset = definePreset(Aura, {
  primitive: {
    borderRadius: {
      none: '0',
      xs: '0',
      sm: '0',
      md: '0',
      lg: '0',
      xl: '0',
    },
  },
  semantic: {
    primary: {
      50: '#f5f3ff',
      100: '#ede9fe',
      200: '#ddd6fe',
      300: '#c4b5fd',
      400: '#a78bfa',
      500: '#8b5cf6',
      600: '#7c3aed',
      700: '#6d28d9',
      800: '#5b21b6',
      900: '#4c1d95',
      950: '#2e1065',
      color: '#a78bfa',
      contrastColor: '#020617',
      hoverColor: '#c4b5fd',
      activeColor: '#7c3aed',
    },
    focusRing: {
      width: '2px',
      style: 'solid',
      color: '{primary.color}',
      offset: '2px',
      shadow: '0 0 12px rgba(139, 92, 246, 0.45)',
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([apiInterceptor, authRefreshInterceptor])),
    provideRouter(routes),
    providePrimeNG({
      theme: {
        preset: TheTerminalPreset,
        options: {
          darkModeSelector: 'none',
        },
      },
    }),
    MessageService,
    ConfirmationService,
  ],
};
