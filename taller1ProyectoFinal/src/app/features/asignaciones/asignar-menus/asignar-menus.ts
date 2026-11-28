import { Component, OnInit, inject, signal } from '@angular/core';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { Asignable, FiltroAsignacion } from '../asignacion.model';
import { AsignacionService } from '../asignacion.service';

@Component({
  selector: 'app-asignar-menus',
  standalone: true,
  imports: [Paginador],
  templateUrl: './asignar-menus.html',
})
export class AsignarMenus implements OnInit {
  private readonly asignacionService = inject(AsignacionService);

  // ---- Lista de Roles (Radio Button: un solo rol) ----
  protected listaRoles = signal<Asignable[]>([]);
  protected paginaRoles = signal<number>(0);
  protected totalPaginasRoles = signal<number>(0);
  protected filtroRoles = signal<string>('');
  protected rolSeleccionado = signal<Asignable | null>(null);

  // ---- Lista de Menús (Check Button: varios menús) ----
  protected listaMenus = signal<Asignable[]>([]);
  protected paginaMenus = signal<number>(0);
  protected totalPaginasMenus = signal<number>(0);
  protected filtroMenus = signal<string>('');
  protected asignacion = signal<FiltroAsignacion>('T');

  protected mensajeError = signal<string>('');

  ngOnInit(): void {
    this.cargarRoles(0);
  }

  // ---------- Lista de Roles ----------

  cargarRoles(pagina = this.paginaRoles()): void {
    this.asignacionService.roles(this.filtroRoles(), pagina).subscribe({
      next: (resultado) => {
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

  protected seleccionarRol(rol: Asignable): void {
    this.rolSeleccionado.set(rol);
    this.cargarMenus(0);
  }

  // ---------- Lista de Menús ----------

  cargarMenus(pagina = this.paginaMenus()): void {
    const rol = this.rolSeleccionado();
    if (!rol) {
      return;
    }
    this.asignacionService.menusDeRol(rol.codigo, this.filtroMenus(), this.asignacion(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarMenus(resultado.pagina - 1);
          return;
        }
        this.listaMenus.set(resultado.contenido);
        this.paginaMenus.set(resultado.pagina);
        this.totalPaginasMenus.set(resultado.totalPaginas);
      },
      error: (err) => this.mostrarError(err, 'No se pudo cargar la lista de menús.')
    });
  }

  protected buscarMenus(event: Event): void {
    this.filtroMenus.set((event.target as HTMLInputElement).value);
    this.cargarMenus(0);
  }

  // Todos / SI asignados / NO asignados
  protected cambiarAsignacion(asignacion: FiltroAsignacion): void {
    this.asignacion.set(asignacion);
    this.cargarMenus(0);
  }

  // Check Button: al marcar o desmarcar se guarda el cambio en ROLME
  protected cambiarMenu(menu: Asignable, event: Event): void {
    const casilla = event.target as HTMLInputElement;
    const rol = this.rolSeleccionado()!;
    this.mensajeError.set('');
    const peticion = casilla.checked
      ? this.asignacionService.asignarMenu(rol.codigo, menu.codigo)
      : this.asignacionService.quitarMenu(rol.codigo, menu.codigo);
    peticion.subscribe({
      next: () => {
        console.log(`Menú ${menu.codigo} ${casilla.checked ? 'asignado al' : 'quitado del'} rol ${rol.codigo}`);
        this.cargarMenus();
      },
      error: (err) => {
        casilla.checked = !casilla.checked; // el cambio no se guardó
        this.mostrarError(err, 'No se pudo guardar el cambio.');
      }
    });
  }

  private mostrarError(err: { status?: number; error?: { message?: string } }, mensaje: string): void {
    console.log('Error al conectar con la API', err);
    this.mensajeError.set(err.status === 403 ? 'No tiene permisos para asignar menús.' : err.error?.message ?? mensaje);
  }
}
