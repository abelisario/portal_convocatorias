import Alpine from 'alpinejs';
import './style.css';

// Global Alpine store for app state
document.addEventListener('alpine:init', () => {
  Alpine.data('app', () => ({
    user: null as { id: number; email: string; nombre: string } | null,
    token: localStorage.getItem('token') || null,

    get isLoggedIn(): boolean {
      return this.token !== null;
    },

    logout(): void {
      localStorage.removeItem('token');
      this.token = null;
      this.user = null;
    },
  }));
});

Alpine.start();
