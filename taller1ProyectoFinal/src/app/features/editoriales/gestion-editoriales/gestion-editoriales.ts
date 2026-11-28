import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import * as bootstrap from 'bootstrap';
import { FiltroEstado } from '../../../core/models/pagina.model';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { Editorial } from '../editorial.model';
import { EditorialService } from '../editorial.service';

@Component({
  selector: 'app-gestion-editoriales',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal, Paginador],
  templateUrl: './gestion-editoriales.html',
})
export class GestionEditoriales implements OnInit {
  private readonly editorialService = inject(EditorialService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;

  protected listaEditoriales = signal<Editorial[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  protected filtro = signal<string>('');
  protected estado = signal<FiltroEstado>(1);

  protected editorialEditada = signal<Editorial | null>(null); // null = adicionar
  protected errorModal = signal<string>('');
  protected guardando = signal<boolean>(false);
  private datosIniciales = '';
  regForm = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.maxLength(40)]),
  });

  get nombre(): FormControl<string | null> {
    return this.regForm.controls.nombre;
  }

  ngOnInit(): void {
    this.cargarEditoriales();
  }

  // ---------- listado ----------

  cargarEditoriales(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.editorialService.listar(this.filtro(), this.estado(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarEditoriales(resultado.pagina - 1);
          return;
        }
        this.listaEditoriales.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaEditoriales.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para gestionar editoriales.' : 'No se pudo cargar la lista de editoriales.');
      }
    });
  }

  protected buscar(event: Event): void {
    this.filtro.set((event.target as HTMLInputElement).value);
    this.cargarEditoriales(0);
  }

  protected cambiarEstado(estado: FiltroEstado): void {
    this.estado.set(estado);
    this.cargarEditoriales(0);
  }

  protected irAPagina(pagina: number): void {
    this.cargarEditoriales(pagina);
  }


  protected nuevaEditorial(): void {
    this.abrirModal(null);
  }

  protected modificar(editorial: Editorial): void {
    this.abrirModal(editorial);
  }

  protected guardar(): void {
    if (this.nombre.invalid) {
      this.nombre.markAsTouched();
      return;
    }
    const editorial = this.editorialEditada();
    const pregunta = editorial ? '¿Seguro de modificar los datos de la editorial?' : '¿Seguro de guardar los datos de la editorial?';
    this.confirmacion.abrir(pregunta, () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const nombre = (this.nombre.value ?? '').trim();
    const editorial = this.editorialEditada();
    const peticion: Observable<Editorial> = editorial
      ? this.editorialService.actualizar(editorial.code, nombre)
      : this.editorialService.crear(nombre);

    this.guardando.set(true);
    this.errorModal.set('');
    peticion.subscribe({
      next: (resultado) => {
        console.log('Editorial guardada con éxito:', resultado);
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarEditoriales();
      },
      error: (err) => {
        console.error('Error al guardar la editorial:', err);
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

  protected eliminar(editorial: Editorial): void {
    this.confirmacion.abrir('¿Seguro de Eliminar la Editorial?', () => {
      this.editorialService.eliminar(editorial.code).subscribe({
        next: () => this.cargarEditoriales(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo eliminar la editorial.')
      });
    });
  }

  protected habilitar(editorial: Editorial): void {
    this.confirmacion.abrir('¿Seguro de Habilitar la Editorial?', () => {
      this.editorialService.habilitar(editorial.code).subscribe({
        next: () => this.cargarEditoriales(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo habilitar la editorial.')
      });
    });
  }

  private abrirModal(editorial: Editorial | null): void {
    this.editorialEditada.set(editorial);
    this.errorModal.set('');
    this.guardando.set(false);
    this.nombre.reset(editorial?.nombre ?? '');
    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }
}
