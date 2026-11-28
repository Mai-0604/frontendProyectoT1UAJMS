import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import * as bootstrap from 'bootstrap';
import { FiltroEstado } from '../../../core/models/pagina.model';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { Autor, AutorRequest, apellidosYNombresAutor } from '../autor.model';
import { AutorService } from '../autor.service';

// Igual que en personas: al menos un apellido (paterno, materno o ambos)
function alMenosUnApellido(grupo: AbstractControl): ValidationErrors | null {
  const ap = (grupo.get('ap')?.value ?? '').trim();
  const am = (grupo.get('am')?.value ?? '').trim();
  return ap === '' && am === '' ? { sinApellido: true } : null;
}

@Component({
  selector: 'app-gestion-autores',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal, Paginador],
  templateUrl: './gestion-autores.html',
})
export class GestionAutores implements OnInit {
  private readonly autorService = inject(AutorService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;
  @ViewChild('modalDetalle') modalDetalle!: ElementRef<HTMLDivElement>;

  protected listaAutores = signal<Autor[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  protected filtro = signal<string>('');
  protected estado = signal<FiltroEstado>(1);

  protected autorEditado = signal<Autor | null>(null); // null = adicionar
  protected errorModal = signal<string>('');
  protected guardando = signal<boolean>(false);
  private datosIniciales = '';

  // V: ver / imprimir
  protected autorDetalle = signal<Autor | null>(null);

  protected readonly apellidosYNombres = apellidosYNombresAutor;

  regForm = new FormGroup({
    nombre: new FormControl('', [Validators.required, Validators.maxLength(60)]),
    ap: new FormControl('', [Validators.maxLength(40)]),
    am: new FormControl('', [Validators.maxLength(40)]),
    genero: new FormControl(''), // opcional
  }, { validators: alMenosUnApellido });

  ngOnInit(): void {
    this.cargarAutores();
  }

  // ---------- listado ----------

  cargarAutores(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.autorService.listar(this.filtro(), this.estado(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarAutores(resultado.pagina - 1);
          return;
        }
        this.listaAutores.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaAutores.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para gestionar autores.' : 'No se pudo cargar la lista de autores.');
      }
    });
  }

  protected buscar(event: Event): void {
    this.filtro.set((event.target as HTMLInputElement).value);
    this.cargarAutores(0);
  }

  protected cambiarEstado(estado: FiltroEstado): void {
    this.estado.set(estado);
    this.cargarAutores(0);
  }

  protected irAPagina(pagina: number): void {
    this.cargarAutores(pagina);
  }


  protected nuevoAutor(): void {
    this.abrirModal(null);
  }

  protected modificar(autor: Autor): void {
    this.autorService.obtener(autor.coda).subscribe({
      next: (datos) => this.abrirModal(datos),
      error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo obtener el autor.')
    });
  }

  protected guardar(): void {
    if (this.regForm.invalid) {
      this.regForm.markAllAsTouched();
      return;
    }
    const pregunta = this.autorEditado() ? '¿Seguro de modificar los datos del autor?' : '¿Seguro de guardar los datos del autor?';
    this.confirmacion.abrir(pregunta, () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const valores = this.regForm.getRawValue();
    const datos: AutorRequest = {
      nombre: (valores.nombre ?? '').trim(),
      ap: valores.ap?.trim() || null,
      am: valores.am?.trim() || null,
      genero: valores.genero || null,
    };
    const autor = this.autorEditado();
    const peticion: Observable<Autor> = autor
      ? this.autorService.actualizar(autor.coda, datos)
      : this.autorService.crear(datos);

    this.guardando.set(true);
    this.errorModal.set('');
    peticion.subscribe({
      next: (resultado) => {
        console.log('Autor guardado con éxito:', resultado);
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarAutores();
      },
      error: (err) => {
        console.error('Error al guardar el autor:', err);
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


  protected eliminar(autor: Autor): void {
    this.confirmacion.abrir('¿Seguro de Eliminar el Autor?', () => {
      this.autorService.eliminar(autor.coda).subscribe({
        next: () => this.cargarAutores(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo eliminar el autor.')
      });
    });
  }

  protected habilitar(autor: Autor): void {
    this.confirmacion.abrir('¿Seguro de habilitar el Autor?', () => {
      this.autorService.habilitar(autor.coda).subscribe({
        next: () => this.cargarAutores(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo habilitar el autor.')
      });
    });
  }

  // ---------- V: ver / imprimir ----------

  protected ver(autor: Autor): void {
    this.autorService.obtener(autor.coda).subscribe({
      next: (datos) => {
        this.autorDetalle.set(datos);
        bootstrap.Modal.getOrCreateInstance(this.modalDetalle.nativeElement).show();
      },
      error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo obtener el autor.')
    });
  }

  protected imprimir(): void {
    window.print();
  }

  protected cerrarDetalle(): void {
    bootstrap.Modal.getInstance(this.modalDetalle.nativeElement)?.hide();
  }

  // ---------- helpers ----------

  protected campoInvalido(campo: 'nombre' | 'ap' | 'am'): boolean {
    const control = this.regForm.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected faltaApellido(): boolean {
    const { ap, am } = this.regForm.controls;
    return this.regForm.hasError('sinApellido') && (ap.touched || ap.dirty || am.touched || am.dirty);
  }

  protected textoGenero(genero: string | null): string {
    return genero === 'M' ? 'Masculino' : genero === 'F' ? 'Femenino' : 'No registrado';
  }

  private abrirModal(autor: Autor | null): void {
    this.autorEditado.set(autor);
    this.errorModal.set('');
    this.guardando.set(false);
    this.regForm.reset({
      nombre: autor?.nombre ?? '',
      ap: autor?.ap ?? '',
      am: autor?.am ?? '',
      genero: autor?.genero ?? '',
    });
    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }
}
