import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import * as bootstrap from 'bootstrap';
import { FiltroEstado } from '../../../core/models/pagina.model';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { Tipo } from '../tipo.model';
import { TipoService } from '../tipo.service';

@Component({
  selector: 'app-gestion-tipos',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal, Paginador],
  templateUrl: './gestion-tipos.html',
})
export class GestionTipos implements OnInit {
  private readonly tipoService = inject(TipoService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;

  protected listaTipos = signal<Tipo[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  protected filtro = signal<string>('');
  protected estado = signal<FiltroEstado>(1);

  protected tipoEditado = signal<Tipo | null>(null); // null = adicionar
  protected errorModal = signal<string>('');
  protected guardando = signal<boolean>(false);
  private datosIniciales = '';
  regForm = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.maxLength(40)]),
    conDocumento: new FormControl(false), // SW de la tabla TIPOS
  });

  get nombre(): FormControl<string | null> {
    return this.regForm.controls.nombre;
  }

  ngOnInit(): void {
    this.cargarTipos();
  }

  // ---------- listado ----------

  cargarTipos(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.tipoService.listar(this.filtro(), this.estado(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarTipos(resultado.pagina - 1);
          return;
        }
        this.listaTipos.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaTipos.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para gestionar tipos.' : 'No se pudo cargar la lista de tipos.');
      }
    });
  }

  protected buscar(event: Event): void {
    this.filtro.set((event.target as HTMLInputElement).value);
    this.cargarTipos(0);
  }

  protected cambiarEstado(estado: FiltroEstado): void {
    this.estado.set(estado);
    this.cargarTipos(0);
  }

  protected irAPagina(pagina: number): void {
    this.cargarTipos(pagina);
  }


  protected nuevoTipo(): void {
    this.abrirModal(null);
  }

  protected modificar(tipo: Tipo): void {
    this.abrirModal(tipo);
  }

  protected guardar(): void {
    if (this.nombre.invalid) {
      this.nombre.markAsTouched();
      return;
    }
    const tipo = this.tipoEditado();
    const pregunta = tipo ? '¿Seguro de modificar los datos del tipo?' : '¿Seguro de guardar los datos del tipo?';
    this.confirmacion.abrir(pregunta, () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const nombre = (this.nombre.value ?? '').trim();
    const sw = this.regForm.controls.conDocumento.value ? 1 : 0;
    const tipo = this.tipoEditado();
    const peticion: Observable<Tipo> = tipo
      ? this.tipoService.actualizar(tipo.codtipo, nombre, sw)
      : this.tipoService.crear(nombre, sw);

    this.guardando.set(true);
    this.errorModal.set('');
    peticion.subscribe({
      next: (resultado) => {
        console.log('Tipo guardado con éxito:', resultado);
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarTipos();
      },
      error: (err) => {
        console.error('Error al guardar el tipo:', err);
        this.guardando.set(false);
        this.errorModal.set(err.error?.message ?? 'No se pudo guardar. Intente nuevamente.');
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

  // ---------- B (eliminar) / H (habilitar) ----------

  protected eliminar(tipo: Tipo): void {
    this.confirmacion.abrir('¿Seguro de Eliminar el Tipo?', () => {
      this.tipoService.eliminar(tipo.codtipo).subscribe({
        next: () => this.cargarTipos(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo eliminar el tipo.')
      });
    });
  }

  protected habilitar(tipo: Tipo): void {
    this.confirmacion.abrir('¿Seguro de Habilitar el Tipo?', () => {
      this.tipoService.habilitar(tipo.codtipo).subscribe({
        next: () => this.cargarTipos(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo habilitar el tipo.')
      });
    });
  }

  private abrirModal(tipo: Tipo | null): void {
    this.tipoEditado.set(tipo);
    this.errorModal.set('');
    this.guardando.set(false);
    this.regForm.reset({ nombre: tipo?.nombre ?? '', conDocumento: tipo?.sw === 1 });
    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }
}
