import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { fechaCorta } from '../../../shared/utils/fechas';
import { FiltrosFecha, PrestamoDetalle, PrestamoFila, textoTipoPrestamo } from '../prestamo.model';
import { DevolucionService } from '../devolucion.service';
import { PrestamoService } from '../prestamo.service';

@Component({
  selector: 'app-gestion-devoluciones',
  standalone: true,
  imports: [ConfirmModal, Paginador],
  templateUrl: './gestion-devoluciones.html',
})
export class GestionDevoluciones implements OnInit {
  private readonly devolucionService = inject(DevolucionService);
  private readonly prestamoService = inject(PrestamoService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;

  // Tabla y paginador
  protected listaPrestamos = signal<PrestamoFila[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');
  protected mensajeExito = signal<string>('');

  protected filtros = signal<FiltrosFecha>({ desde: '', hasta: '', estudiante: '' });
  protected nro = signal<string>('');
  protected situacion = signal<'P' | 'D'>('P');

  protected prestamoSeleccionado = signal<PrestamoDetalle | null>(null);
  // Ejemplares marcados para devolver (checkbox)
  protected marcados = signal<Set<number>>(new Set());
  protected guardando = signal<boolean>(false);

  protected readonly fechaCorta = fechaCorta;
  protected readonly textoTipoPrestamo = textoTipoPrestamo;

  ngOnInit(): void {
    this.cargarPrestamos();
  }

  // ---------- listado ----------

  cargarPrestamos(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.devolucionService.prestamos(this.filtros(), this.nro(), this.situacion(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarPrestamos(resultado.pagina - 1);
          return;
        }
        this.listaPrestamos.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaPrestamos.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para registrar devoluciones.'
          : err.error?.message ?? 'No se pudo cargar la lista de préstamos.');
      }
    });
  }

  protected cambiarFecha(campo: 'desde' | 'hasta', event: Event): void {
    this.filtros.update(f => ({ ...f, [campo]: (event.target as HTMLInputElement).value }));
    this.cargarPrestamos(0);
  }

  protected buscarEstudiante(event: Event): void {
    this.filtros.update(f => ({ ...f, estudiante: (event.target as HTMLInputElement).value }));
    this.cargarPrestamos(0);
  }

  protected buscarNro(event: Event): void {
    this.nro.set((event.target as HTMLInputElement).value.trim());
    this.cargarPrestamos(0);
  }

  protected cambiarSituacion(situacion: 'P' | 'D'): void {
    this.situacion.set(situacion);
    this.prestamoSeleccionado.set(null);
    this.cargarPrestamos(0);
  }

  protected irAPagina(pagina: number): void {
    this.cargarPrestamos(pagina);
  }

  protected seleccionar(prestamo: PrestamoFila): void {
    this.mensajeExito.set('');
    this.cargarDetalle(prestamo.codp);
  }

  private cargarDetalle(codp: number): void {
    this.prestamoService.obtener(codp).subscribe({
      next: (detalle) => {
        this.prestamoSeleccionado.set(detalle);
        this.marcados.set(new Set());
      },
      error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo obtener el préstamo.')
    });
  }

  // ---------- devolución ----------

  protected marcar(codinv: number, event: Event): void {
    const marcado = (event.target as HTMLInputElement).checked;
    this.marcados.update(actual => {
      const nuevo = new Set(actual);
      if (marcado) {
        nuevo.add(codinv);
      } else {
        nuevo.delete(codinv);
      }
      return nuevo;
    });
  }

  protected guardarDevolucion(): void {
    const prestamo = this.prestamoSeleccionado();
    if (!prestamo || this.marcados().size === 0) {
      this.mensajeError.set('Seleccione un préstamo y marque los ejemplares que se devuelven.');
      return;
    }
    this.confirmacion.abrir('¿Seguro de guardar la Devolución?', () => {
      this.guardando.set(true);
      this.mensajeError.set('');
      this.devolucionService.registrar(prestamo.codp, [...this.marcados()]).subscribe({
        next: (resultado) => {
          console.log('Devolución guardada con éxito:', resultado);
          this.guardando.set(false);
          this.mensajeExito.set(`Devolución Nro. ${resultado.codd} registrada.`);
          this.cargarDetalle(prestamo.codp);
          this.cargarPrestamos();
        },
        error: (err) => {
          console.error('Error al guardar la devolución:', err);
          this.guardando.set(false);
          this.mensajeError.set(err.error?.message ?? 'No se pudo guardar la devolución.');
        }
      });
    });
  }
}
