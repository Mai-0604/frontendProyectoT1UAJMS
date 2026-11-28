import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FiltroEstado } from '../../../core/models/pagina.model';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { fechaCorta } from '../../../shared/utils/fechas';
import { DevolucionDetalle, DevolucionFila, FiltrosFecha } from '../prestamo.model';
import { DevolucionService } from '../devolucion.service';

@Component({
  selector: 'app-anular-devoluciones',
  standalone: true,
  imports: [ConfirmModal, Paginador],
  templateUrl: './anular-devoluciones.html',
})
export class AnularDevoluciones implements OnInit {
  private readonly devolucionService = inject(DevolucionService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;

  // Tabla y paginador
  protected listaDevoluciones = signal<DevolucionFila[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  protected filtros = signal<FiltrosFecha>({ desde: '', hasta: '', estudiante: '' });
  protected estado = signal<FiltroEstado>(1);

  protected devolucionSeleccionada = signal<DevolucionDetalle | null>(null);

  protected readonly fechaCorta = fechaCorta;

  ngOnInit(): void {
    this.cargarDevoluciones();
  }

  cargarDevoluciones(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.devolucionService.listar(this.filtros(), this.estado(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarDevoluciones(resultado.pagina - 1);
          return;
        }
        this.listaDevoluciones.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaDevoluciones.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para anular devoluciones.'
          : err.error?.message ?? 'No se pudo cargar la lista de devoluciones.');
      }
    });
  }

  protected cambiarFecha(campo: 'desde' | 'hasta', event: Event): void {
    this.filtros.update(f => ({ ...f, [campo]: (event.target as HTMLInputElement).value }));
    this.cargarDevoluciones(0);
  }

  protected buscar(event: Event): void {
    this.filtros.update(f => ({ ...f, estudiante: (event.target as HTMLInputElement).value }));
    this.cargarDevoluciones(0);
  }

  protected cambiarEstado(estado: FiltroEstado): void {
    this.estado.set(estado);
    this.cargarDevoluciones(0);
  }

  protected irAPagina(pagina: number): void {
    this.cargarDevoluciones(pagina);
  }

  protected seleccionar(devolucion: DevolucionFila): void {
    this.devolucionService.obtener(devolucion.codd).subscribe({
      next: (detalle) => this.devolucionSeleccionada.set(detalle),
      error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo obtener la devolución.')
    });
  }

  // (B): elimina la devolución y revierte los devueltos a prestados
  protected anular(devolucion: DevolucionFila): void {
    this.confirmacion.abrir('¿Seguro de Anular la Devolución?', () => {
      this.devolucionService.anular(devolucion.codd).subscribe({
        next: (detalle) => {
          console.log('Devolución anulada:', detalle);
          if (this.devolucionSeleccionada()?.codd === detalle.codd) {
            this.devolucionSeleccionada.set(detalle);
          }
          this.cargarDevoluciones();
        },
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo anular la devolución.')
      });
    });
  }
}
