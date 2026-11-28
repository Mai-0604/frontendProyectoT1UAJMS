import { Component, signal, inject, OnInit, ViewChild } from '@angular/core';
import { Router, RouterOutlet, RouterLink } from '@angular/router';
import { FOTO_POR_DEFECTO, urlFoto } from '../../core/config/api.config';
import { Auth } from '../../core/services/auth';
import { MenuDto, RoleDto } from '../../core/models/auth.models';
import { CambiarFoto } from '../../features/auth/cambiar-foto/cambiar-foto';
import { Login } from '../../features/auth/login/login';

export type ModoModal = 'conectar' | 'desconectar';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, Login, CambiarFoto],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout implements OnInit {
  private authService = inject(Auth);
  private router = inject(Router);

  @ViewChild('cambiarFoto') cambiarFoto!: CambiarFoto;

  protected mostrarModal = signal<boolean>(false);
  protected modoModal = signal<ModoModal>('conectar');
  protected nombreUsuario = signal<string>('Invitado');
  protected fotoUsuario = signal<string>(FOTO_POR_DEFECTO);
  protected fechaLiteral = signal<string>('');
  protected menuAbierto = signal<boolean>(false);

  protected loginAbierto = signal<boolean>(false);
  protected roles = signal<RoleDto[]>([]);
  protected rolSeleccionado = signal<number>(0);
  protected menus = signal<MenuDto[]>([]);
  protected sesionIniciada = signal<boolean>(false);

  ngOnInit(): void {
    this.calcularFechaLiteral();
    this.inicializarEstado();
  }

  private inicializarEstado(): void {
    if (this.authService.isLoggedIn()) {
      this.activarModoConectado();
      return;
    }
    this.activarModoInvitado();
  }

  private activarModoConectado(): void {
    this.sesionIniciada.set(true);
    this.modoModal.set('desconectar');
   
    const usuario = this.authService.getUsuario();
    this.nombreUsuario.set(usuario?.user || usuario?.username || '');
    this.cargarPerfil();
    this.cargarMisRoles();
  }

  
  private cargarPerfil(): void {
    this.authService.getPerfil().subscribe({
      next: (perfil) => {
        
        this.fotoUsuario.set(urlFoto(perfil.foto));       
        if (!this.nombreUsuario()) {
          const nombreCompleto = [perfil.nombre, perfil.ap, perfil.am]
            .filter(parte => !!parte && parte.trim() !== '')
            .map(parte => parte!.trim())
            .join(' ');
          this.nombreUsuario.set(nombreCompleto || perfil.login);
        }
      },
      error: (err) => {
        console.log('Error al obtener el perfil del usuario', err);
        
        if (err.status === 401) {
          this.authService.logout();
          this.activarModoInvitado();
        }
      }
    });
  }

  private activarModoInvitado(): void {
    this.sesionIniciada.set(false);    this.modoModal.set('conectar');
    this.nombreUsuario.set('Invitado');
    this.fotoUsuario.set(FOTO_POR_DEFECTO);
    this.roles.set([]);
    this.rolSeleccionado.set(0);
    this.menus.set([]);
  }

  
  private cargarMisRoles(): void {
    this.authService.getMisRoles().subscribe({
      next: (lista) => {
        this.roles.set(lista);
        if (lista.length > 0) {
          this.seleccionarRol(lista[0].codr);
        } else {
          this.rolSeleccionado.set(0);
          this.menus.set([]);
        }
      },
      error: (err) => {
        console.log('Error al obtener los roles del usuario', err);
        this.roles.set([]);
        this.menus.set([]);
      }
    });
  }

  protected cambiarRol(event: Event): void {
    const codr = Number((event.target as HTMLSelectElement).value);
    this.seleccionarRol(codr);
  }

  private seleccionarRol(codr: number): void {
    this.rolSeleccionado.set(codr);
    this.cargarMenusDeRol(codr);
  }

  
  private cargarMenusDeRol(codr: number): void {
    this.authService.getMenusDeMiRol(codr).subscribe({
      next: (lista) => this.menus.set(lista),
      error: (err) => {
        console.log('Error al obtener los menús del rol', err);
        this.menus.set([]);
      }
    });
  }

  private calcularFechaLiteral(): void {
    const ahora = new Date();
    const opciones: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    };
    let fecha = ahora.toLocaleDateString('es-ES', opciones);
    fecha = fecha.charAt(0).toUpperCase() + fecha.slice(1);
    this.fechaLiteral.set(fecha);
  }

  protected alternarMenu(): void {
    this.menuAbierto.update(visible => !visible);
  }

  protected cerrarMenu(): void {
    this.menuAbierto.set(false);
  }


  protected alternarModal(event: Event): void {
    this.mostrarModal.update(visible => !visible);
    event.stopPropagation();
  }

  protected cerrarModal(): void {
    this.mostrarModal.set(false);
  }

  
  protected usarFotoPorDefecto(): void {
    this.fotoUsuario.set(FOTO_POR_DEFECTO);
  }

  
  protected abrirCambiarFoto(): void {
    if (!this.sesionIniciada()) {
      return;
    }
    this.mostrarModal.set(false);
    this.cambiarFoto.abrir();
  }

  
  protected alCambiarFoto(nombre: string | null): void {
    this.fotoUsuario.set(urlFoto(nombre));
  }

  protected manejarAccionModal(): void {
    this.mostrarModal.set(false);
    if (this.modoModal() === 'conectar') {
      this.loginAbierto.set(true);
    } else {
      this.authService.logout();
      this.activarModoInvitado();
      this.router.navigate(['/inicio']);
    }
  }

  protected alAutenticar(): void {
    this.loginAbierto.set(false);
    this.activarModoConectado();
  }

  protected cerrarLogin(): void {
    this.loginAbierto.set(false);
  }
}
