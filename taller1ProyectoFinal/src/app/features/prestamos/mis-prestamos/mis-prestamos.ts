import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import * as bootstrap from 'bootstrap';
import { Auth } from '../../../core/services/auth';
import { fechaCorta } from '../../../shared/utils/fechas';
import { DetalleEjemplar, Libro, PrestamoDetalle, PrestamoFila, textoTipoPrestamo } from '../prestamo.model';
import { MisPrestamosService } from '../mis-prestamos.service';

// Mis Préstamos (igual que en la app móvil): el usuario conectado ve sus préstamos,
// el detalle de cada uno (modal 1) y los datos básicos de cada libro (modal 2)
@Component({
  selector: 'app-mis-prestamos',
  standalone: true,
  imports: [],
  templateUrl: './mis-prestamos.html',
})
export class MisPrestamos implements OnInit {
  private readonly misPrestamosService = inject(MisPrestamosService);
  private readonly authService = inject(Auth);

  @ViewChild('modalPrestamo') modalPrestamo!: ElementRef<HTMLDivElement>;
  @ViewChild('modalLibro') modalLibro!: ElementRef<HTMLDivElement>;

  protected usuario = this.authService.getUsuario();
  protected listaPrestamos = signal<PrestamoFila[]>([]);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  // Modal 1: datos del préstamo / Modal 2: datos del libro
  protected prestamo = signal<PrestamoDetalle | null>(null);
  protected libro = signal<Libro | null>(null);
  protected estadoLibro = signal<number>(1);
  protected errorModal = signal<string>('');

  protected readonly fechaCorta = fechaCorta;
  protected readonly textoTipoPrestamo = textoTipoPrestamo;

  ngOnInit(): void {
    this.cargarPrestamos();
  }

  cargarPrestamos(): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.misPrestamosService.listar().subscribe({
      next: (lista) => {
        this.listaPrestamos.set(lista);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaPrestamos.set([]);
        this.mensajeError.set(err.error?.message ?? 'No se pudo cargar la lista de préstamos.');
      }
    });
  }

  // V: datos del préstamo y sus libros
  protected verPrestamo(fila: PrestamoFila): void {
    this.misPrestamosService.obtener(fila.codp).subscribe({
      next: (detalle) => {
        this.prestamo.set(detalle);
        bootstrap.Modal.getOrCreateInstance(this.modalPrestamo.nativeElement).show();
      },
      error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo obtener el préstamo.')
    });
  }

  // V de un libro: datos básicos del libro (se abre encima del modal del préstamo)
  protected verLibro(ejemplar: DetalleEjemplar): void {
    this.errorModal.set('');
    this.misPrestamosService.libro(ejemplar.codinv).subscribe({
      next: (datos) => {
        this.libro.set(datos);
        this.estadoLibro.set(ejemplar.estado);
        bootstrap.Modal.getOrCreateInstance(this.modalLibro.nativeElement).show();
      },
      error: (err) => this.errorModal.set(err.error?.message ?? 'No se pudo obtener los datos del libro.')
    });
  }

  protected cerrarPrestamo(): void {
    bootstrap.Modal.getInstance(this.modalPrestamo.nativeElement)?.hide();
  }

  protected cerrarLibro(): void {
    bootstrap.Modal.getInstance(this.modalLibro.nativeElement)?.hide();
  }
}
