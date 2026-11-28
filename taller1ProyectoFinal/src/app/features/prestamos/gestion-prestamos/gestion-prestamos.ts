import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import * as bootstrap from 'bootstrap';
import { Opcion } from '../../../core/models/opcion.model';
import { FiltroEstado } from '../../../core/models/pagina.model';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { fechaCorta, hoyISO } from '../../../shared/utils/fechas';
import { FiltrosFecha, PrestamoDetalle, PrestamoFila, PrestamoRequest, textoTipoPrestamo } from '../prestamo.model';
import { PrestamoService } from '../prestamo.service';

// DETALLE EJEMPLARES: al menos un ejemplar elegido
function alMenosUnEjemplar(control: AbstractControl): ValidationErrors | null {
  const valores = (control as FormArray).controls.map(c => c.value).filter(v => v !== null);
  return valores.length === 0 ? { sinEjemplares: true } : null;
}

// La fecha fin no puede ser anterior a la fecha de inicio
function fechasValidas(grupo: AbstractControl): ValidationErrors | null {
  const fini = grupo.get('fini')?.value;
  const ffin = grupo.get('ffin')?.value;
  return fini && ffin && ffin < fini ? { fechasInvalidas: true } : null;
}

@Component({
  selector: 'app-gestion-prestamos',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal, Paginador],
  templateUrl: './gestion-prestamos.html',
})
export class GestionPrestamos implements OnInit {
  private readonly prestamoService = inject(PrestamoService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;
  @ViewChild('modalComprobante') modalComprobante!: ElementRef<HTMLDivElement>;

  protected listaPrestamos = signal<PrestamoFila[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  protected filtros = signal<FiltrosFecha>({ desde: '', hasta: '', estudiante: '' });
  protected estado = signal<FiltroEstado>(1);

  protected prestamoSeleccionado = signal<PrestamoDetalle | null>(null);

  protected estudiantes = signal<Opcion[]>([]);
  protected ejemplaresLibres = signal<Opcion[]>([]);
  protected errorModal = signal<string>('');
  protected guardando = signal<boolean>(false);
  private datosIniciales = '';

  // V: comprobante
  protected comprobante = signal<PrestamoDetalle | null>(null);

  protected readonly fechaCorta = fechaCorta;
  protected readonly textoTipoPrestamo = textoTipoPrestamo;

  regForm = new FormGroup({
    fecha: new FormControl<string | null>(null, [Validators.required]),
    fini: new FormControl<string | null>(null, [Validators.required]),
    ffin: new FormControl<string | null>(null, [Validators.required]),
    tipopres: new FormControl<number | null>(null, [Validators.required]),
    ci: new FormControl<number | null>(null, [Validators.required]),
    ejemplares: new FormArray<FormControl<number | null>>([], [alMenosUnEjemplar]),
  }, { validators: fechasValidas });

  get ejemplares(): FormArray<FormControl<number | null>> {
    return this.regForm.controls.ejemplares;
  }

  ngOnInit(): void {
    this.cargarPrestamos();
  }

  // ---------- listado ----------

  cargarPrestamos(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.prestamoService.listar(this.filtros(), this.estado(), pagina).subscribe({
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
        this.refrescarSeleccionado();
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaPrestamos.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para gestionar préstamos.'
          : err.error?.message ?? 'No se pudo cargar la lista de préstamos.');
      }
    });
  }

  protected cambiarFecha(campo: 'desde' | 'hasta', event: Event): void {
    this.filtros.update(f => ({ ...f, [campo]: (event.target as HTMLInputElement).value }));
    this.cargarPrestamos(0);
  }

  protected buscar(event: Event): void {
    this.filtros.update(f => ({ ...f, estudiante: (event.target as HTMLInputElement).value }));
    this.cargarPrestamos(0);
  }

  protected cambiarEstado(estado: FiltroEstado): void {
    this.estado.set(estado);
    this.cargarPrestamos(0);
  }

  protected irAPagina(pagina: number): void {
    this.cargarPrestamos(pagina);
  }

  protected seleccionar(prestamo: PrestamoFila): void {
    this.prestamoService.obtener(prestamo.codp).subscribe({
      next: (detalle) => this.prestamoSeleccionado.set(detalle),
      error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo obtener el préstamo.')
    });
  }

  private refrescarSeleccionado(): void {
    const actual = this.prestamoSeleccionado();
    if (actual) {
      this.prestamoService.obtener(actual.codp).subscribe({
        next: (detalle) => this.prestamoSeleccionado.set(detalle),
        error: () => this.prestamoSeleccionado.set(null)
      });
    }
  }


  protected nuevoPrestamo(): void {
    this.errorModal.set('');
    this.guardando.set(false);
    this.ejemplares.clear();
    this.ejemplares.push(new FormControl<number | null>(null));
    const hoy = hoyISO();
    this.regForm.reset({ fecha: hoy, fini: hoy, ffin: hoy, tipopres: null, ci: null, ejemplares: [null] });

    // Listas: estudiantes (personal Público con cédula) y ejemplares LIBRES
    this.prestamoService.estudiantes().subscribe({
      next: (lista) => this.estudiantes.set(lista),
      error: (err) => this.errorModal.set(err.error?.message ?? 'No se pudo obtener la lista de estudiantes.')
    });
    this.prestamoService.ejemplaresLibres().subscribe({
      next: (lista) => this.ejemplaresLibres.set(lista),
      error: (err) => this.errorModal.set(err.error?.message ?? 'No se pudo obtener la lista de ejemplares.')
    });
    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }

  // Botón (+): nueva fila para otro ejemplar
  protected agregarFila(): void {
    this.ejemplares.push(new FormControl<number | null>(null));
  }

  // Botón (x): elimina el ejemplar de la fila
  protected quitarFila(indice: number): void {
    this.ejemplares.removeAt(indice);
    this.ejemplares.markAsTouched();
  }

  // Cada Combo Box muestra los ejemplares libres que no se eligieron en otra fila
  protected libresParaFila(indice: number): Opcion[] {
    const elegidos = this.ejemplares.controls.filter((_, i) => i !== indice).map(c => c.value);
    return this.ejemplaresLibres().filter(e => !elegidos.includes(e.codigo));
  }

  protected guardar(): void {
    if (this.regForm.invalid) {
      this.regForm.markAllAsTouched();
      return;
    }
    this.confirmacion.abrir('¿Seguro de guardar el Préstamo?', () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const v = this.regForm.getRawValue();
    const datos: PrestamoRequest = {
      fecha: v.fecha!,
      fini: v.fini!,
      ffin: v.ffin!,
      tipopres: v.tipopres!,
      ci: v.ci!,
      ejemplares: v.ejemplares.filter((c): c is number => c !== null),
    };
    this.guardando.set(true);
    this.errorModal.set('');
    this.prestamoService.crear(datos).subscribe({
      next: (resultado) => {
        console.log('Préstamo guardado con éxito:', resultado);
        this.guardando.set(false);
        this.cerrarModal();
        this.prestamoSeleccionado.set(resultado);
        this.cargarPrestamos(0);
      },
      error: (err) => {
        console.error('Error al guardar el préstamo:', err);
        this.guardando.set(false);
        this.errorModal.set(err.error?.message ?? 'No se pudo guardar. Intente nuevamente.');
        // Si otro préstamo ocupó un ejemplar, se actualiza la lista de libres
        this.prestamoService.ejemplaresLibres().subscribe(lista => this.ejemplaresLibres.set(lista));
      }
    });
  }

  protected cancelar(): void {
    if (this.guardando()) {
      return;
    }
    const hayCambios = huellaFormulario(this.regForm.getRawValue()) !== this.datosIniciales;
    this.confirmacion.confirmarCancelar(hayCambios, () => this.cerrarModal());
  }

  protected cerrarModal(): void {
    bootstrap.Modal.getInstance(this.modalElement.nativeElement)?.hide();
  }


  protected eliminar(prestamo: PrestamoFila): void {
    this.confirmacion.abrir('¿Seguro de Eliminar el Préstamo?', () => {
      this.prestamoService.eliminar(prestamo.codp).subscribe({
        next: () => this.cargarPrestamos(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo eliminar el préstamo.')
      });
    });
  }

  // ---------- V: comprobante de préstamo ----------

  protected verComprobante(prestamo: PrestamoFila): void {
    this.prestamoService.obtener(prestamo.codp).subscribe({
      next: (detalle) => {
        this.comprobante.set(detalle);
        bootstrap.Modal.getOrCreateInstance(this.modalComprobante.nativeElement).show();
      },
      error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo obtener el préstamo.')
    });
  }

  protected imprimir(): void {
    window.print();
  }

  protected cerrarComprobante(): void {
    bootstrap.Modal.getInstance(this.modalComprobante.nativeElement)?.hide();
  }

  protected campoInvalido(campo: 'fecha' | 'fini' | 'ffin' | 'tipopres' | 'ci'): boolean {
    const control = this.regForm.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }
}
