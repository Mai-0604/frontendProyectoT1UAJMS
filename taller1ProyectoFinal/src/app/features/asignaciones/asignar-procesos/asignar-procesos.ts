import { Component, OnInit, inject, signal } from '@angular/core';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { Asignable, FiltroAsignacion } from '../asignacion.model';
import { AsignacionService } from '../asignacion.service';

@Component({
  selector: 'app-asignar-procesos',
  standalone: true,
  imports: [Paginador],
  templateUrl: './asignar-procesos.html',
})
export class AsignarProcesos implements OnInit {
  private readonly asignacionService = inject(AsignacionService);

  // ---- Lista de Menús (Radio Button: un solo menú) ----
  protected listaMenus = signal<Asignable[]>([]);
  protected paginaMenus = signal<number>(0);
  protected totalPaginasMenus = signal<number>(0);
  protected filtroMenus = signal<string>('');
  protected menuSeleccionado = signal<Asignable | null>(null);

  // ---- Lista de Procesos (Check Button: varios procesos) ----
  protected listaProcesos = signal<Asignable[]>([]);
  protected paginaProcesos = signal<number>(0);
  protected totalPaginasProcesos = signal<number>(0);
  protected filtroProcesos = signal<string>('');
  protected asignacion = signal<FiltroAsignacion>('T');

  protected mensajeError = signal<string>('');

  ngOnInit(): void {
    this.cargarMenus(0);
  }

  // ---------- Lista de Menús ----------

  cargarMenus(pagina = this.paginaMenus()): void {
    this.asignacionService.menus(this.filtroMenus(), pagina).subscribe({
      next: (resultado) => {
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

  protected seleccionarMenu(menu: Asignable): void {
    this.menuSeleccionado.set(menu);
    this.cargarProcesos(0);
  }

  // ---------- Lista de Procesos ----------

  cargarProcesos(pagina = this.paginaProcesos()): void {
    const menu = this.menuSeleccionado();
    if (!menu) {
      return;
    }
    this.asignacionService.procesosDeMenu(menu.codigo, this.filtroProcesos(), this.asignacion(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarProcesos(resultado.pagina - 1);
          return;
        }
        this.listaProcesos.set(resultado.contenido);
        this.paginaProcesos.set(resultado.pagina);
        this.totalPaginasProcesos.set(resultado.totalPaginas);
      },
      error: (err) => this.mostrarError(err, 'No se pudo cargar la lista de procesos.')
    });
  }

  protected buscarProcesos(event: Event): void {
    this.filtroProcesos.set((event.target as HTMLInputElement).value);
    this.cargarProcesos(0);
  }

  // Todos / SI asignados / NO asignados
  protected cambiarAsignacion(asignacion: FiltroAsignacion): void {
    this.asignacion.set(asignacion);
    this.cargarProcesos(0);
  }

  // Check Button: al marcar o desmarcar se guarda el cambio en MEPRO
  protected cambiarProceso(proceso: Asignable, event: Event): void {
    const casilla = event.target as HTMLInputElement;
    const menu = this.menuSeleccionado()!;
    this.mensajeError.set('');
    const peticion = casilla.checked
      ? this.asignacionService.asignarProceso(menu.codigo, proceso.codigo)
      : this.asignacionService.quitarProceso(menu.codigo, proceso.codigo);
    peticion.subscribe({
      next: () => {
        console.log(`Proceso ${proceso.codigo} ${casilla.checked ? 'asignado al' : 'quitado del'} menú ${menu.codigo}`);
        this.cargarProcesos();
      },
      error: (err) => {
        casilla.checked = !casilla.checked; // el cambio no se guardó
        this.mostrarError(err, 'No se pudo guardar el cambio.');
      }
    });
  }

  private mostrarError(err: { status?: number; error?: { message?: string } }, mensaje: string): void {
    console.log('Error al conectar con la API', err);
    this.mensajeError.set(err.status === 403 ? 'No tiene permisos para asignar procesos.' : err.error?.message ?? mensaje);
  }
}
