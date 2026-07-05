import Alpine from 'alpinejs';
import { api } from './api';
import './style.css';

interface User {
  id: number;
  email: string;
  nombre: string | null;
}

document.addEventListener('alpine:init', () => {
  Alpine.data('app', () => ({
    page: 'home',
    user: null as User | null,
    token: localStorage.getItem('token') || null,
    error: '',
    loading: false,

    // Auth forms
    loginForm: { email: '', password: '' },
    registerForm: { email: '', password: '', nombre: '' },
    profileForm: { nombre: '' },

    get isLoggedIn(): boolean {
      return this.token !== null;
    },

    navigate(page: string) {
      this.page = page;
      this.error = '';
      if (page === 'profile' && this.isLoggedIn) this.loadProfile();
    },

    async doRegister() {
      this.loading = true;
      this.error = '';
      try {
        const { user } = await api.register(this.registerForm);
        this.registerForm = { email: '', password: '', nombre: '' };
        this.error = 'Registro exitoso. Ahora inicia sesion.';
        this.page = 'login';
      } catch (e) {
        this.error = (e as Error).message;
      } finally {
        this.loading = false;
      }
    },

    async doLogin() {
      this.loading = true;
      this.error = '';
      try {
        const { token, user } = await api.login(this.loginForm);
        localStorage.setItem('token', token);
        this.token = token;
        this.user = user;
        this.loginForm = { email: '', password: '' };
        this.page = 'home';
      } catch (e) {
        this.error = (e as Error).message;
      } finally {
        this.loading = false;
      }
    },

    logout() {
      localStorage.removeItem('token');
      this.token = null;
      this.user = null;
      this.page = 'home';
    },

    async loadProfile() {
      try {
        this.user = await api.getProfile();
        this.profileForm.nombre = this.user?.nombre || '';
      } catch {
        this.logout();
      }
    },

    async doUpdateProfile() {
      this.loading = true;
      this.error = '';
      try {
        const { user } = await api.updateProfile(this.profileForm.nombre);
        this.user = user;
        this.error = 'Perfil actualizado';
      } catch (e) {
        this.error = (e as Error).message;
      } finally {
        this.loading = false;
      }
    },

    // Convocatorias
    convocatorias: [] as Array<Record<string, unknown>>,
    totalConvocatorias: 0,
    currentPage: 1,
    filters: { estado: '', entidad: '', q: '' },

    async loadConvocatorias() {
      this.loading = true;
      const params: Record<string, string> = { page: String(this.currentPage), limit: '20' };
      if (this.filters.estado) params.estado = this.filters.estado;
      if (this.filters.entidad) params.entidad = this.filters.entidad;
      if (this.filters.q) params.q = this.filters.q;
      try {
        const res = await api.getConvocatorias(params);
        this.convocatorias = res.data;
        this.totalConvocatorias = res.totalAproximado;
      } catch (e) {
        this.error = (e as Error).message;
      } finally {
        this.loading = false;
      }
    },

    async doSearch() {
      this.currentPage = 1;
      await this.loadConvocatorias();
    },

    async nextPage() {
      this.currentPage++;
      await this.loadConvocatorias();
    },

    async prevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
        await this.loadConvocatorias();
      }
    },

    // Bookmarks
    bookmarks: [] as Array<{ id: number; convocatoria_id: string; convocatoria: Record<string, unknown>; saved_at: string }>,
    bookmarksTotal: 0,

    async loadBookmarks() {
      try {
        const res = await api.getBookmarks();
        this.bookmarks = res.data;
        this.bookmarksTotal = res.total;
      } catch (e) {
        this.error = (e as Error).message;
      }
    },

    async doAddBookmark(item: Record<string, unknown>) {
      try {
        await api.addBookmark({ convocatoria_id: item.id as string, convocatoria_snapshot: item });
        this.error = 'Guardada como favorita';
      } catch (e) {
        this.error = (e as Error).message;
      }
    },

    async doRemoveBookmark(id: number) {
      try {
        await api.removeBookmark(id);
        this.bookmarks = this.bookmarks.filter((b) => b.id !== id);
        this.bookmarksTotal--;
      } catch (e) {
        this.error = (e as Error).message;
      }
    },
  }));
});

Alpine.start();