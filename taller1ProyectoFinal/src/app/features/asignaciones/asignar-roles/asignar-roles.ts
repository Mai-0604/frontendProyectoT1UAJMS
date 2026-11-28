import { Component, OnInit, inject, signal } from '@angular/core';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { Asignable, FiltroAsignacion, UsuarioFila } from '../asignacion.model';
import { AsignacionService } from '../asignacion.service';

@Component({
  selector: 'app-asignar-roles',
  standalone: true,
  imports: [Paginador],
  templateUrl: './asignar-roles.html',
})
export class AsignarRoles implements OnInit {
  private readonly asignacionService = inject(AsignacionService);

  // ---- Lista de Usuarios (Radio Button: un solo usuario) ----
  protected listaUsuarios = signal<UsuarioFila[]>([]);
  protected paginaUsuarios = signal<number>(0);
  protected totalPaginasUsuarios = signal<number>(0);
  protected filtroUsuarios = signal<string>('');
  protected usuarioSeleccionado = signal<UsuarioFila | null>(null);

  // ---- Lista de Roles (Check Button: varios roles) ----
  protected listaRoles = signal<Asignable[]>([]);
  protected paginaRoles = signal<number>(0);
  protected totalPaginasRoles = signal<number>(0);
  protected filtroRoles = signal<string>('');
  protected asignacion = signal<FiltroAsignacion>('T');

  protected mensajeError = signal<string>('');

  ngOnInit(): void {
    this.cargarUsuarios(0);
  }

  // ---------- Lista de Usuarios ----------

  cargarUsuarios(pagina = this.paginaUsuarios()): void {
    this.asignacionService.usuarios(this.filtroUsuarios(), pagina).subscribe({
      next: (resultado) => {
        this.listaUsuarios.set(resultado.contenido);
        this.paginaUsuarios.set(resultado.pagina);
        this.totalPaginasUsuarios.set(resultado.totalPaginas);
      },
      error: (err) => this.mostrarError(err, 'No se pudo cargar la lista de usuarios.')
    });
  }

  protected buscarUsuarios(event: Event): void {
    this.filtroUsuarios.set((event.target as HTMLInputElement).value);
    this.cargarUsuarios(0);
  }

  protected seleccionarUsuario(usuario: UsuarioFila): void {
    this.usuarioSeleccionado.set(usuario);
    this.cargarRoles(0);
  }

  // ---------- Lista de Roles ----------

  cargarRoles(pagina = this.paginaRoles()): void {
    const usuario = this.usuarioSeleccionado();
    if (!usuario) {
      return;
    }
    this.asignacionService.rolesDeUsuario(usuario.login, this.filtroRoles(), this.asignacion(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarRoles(resultado.pagina - 1);
          return;
        }
        this.listaRoles.set(resultado.contenido);
        this.paginaRoles.set(resultado.pagina);
        this.totalPaginasRoles.set(resultado.totalPaginas);
      },
      error: (err) => this.mostrarError(err, 'No se pudo cargar la lista de roles.')
    });
  }

  protected buscarRoles(event: Event): void {
    this.filtroRoles.set((event.target as HTMLInputElement).value);
    this.cargarRoles(0);
  }

  // Todos / SI asignados / NO asignados
  protected cambiarAsignacion(asignacion: FiltroAsignacion): void {
    this.asignacion.set(asignacion);
    this.cargarRoles(0);
  }

  // Check Button: al marcar o desmarcar se guarda el cambio en ROLUSU
  protected cambiarRol(rol: Asignable, event: Event): void {
    const casilla = event.target as HTMLInputElement;
    const usuario = this.usuarioSeleccionado()!;
    this.mensajeError.set('');
    const peticion = casilla.checked
      ? this.asignacionService.asignarRol(usuario.login, rol.codigo)
      : this.asignacionService.quitarRol(usuario.login, rol.codigo);
    peticion.subscribe({
      next: () => {
        console.log(`Rol ${rol.codigo} ${casilla.checked ? 'asignado a' : 'quitado de'} ${usuario.login}`);
        this.cargarRoles();
      },
      error: (err) => {
        casilla.checked = !casilla.checked; // el cambio no se guardó
        this.mostrarError(err, 'No se pudo guardar el cambio.');
      }
    });
  }

  private mostrarError(err: { status?: number; error?: { message?: string } }, mensaje: string): void {
    console.log('Error al conectar con la API', err);
    this.mensajeError.set(err.status === 403 ? 'No tiene permisos para asignar roles.' : err.error?.message ?? mensaje);
  }
}
