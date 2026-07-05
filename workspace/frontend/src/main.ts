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
  }));
});

Alpine.start();