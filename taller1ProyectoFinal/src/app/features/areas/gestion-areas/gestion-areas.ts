import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import * as bootstrap from 'bootstrap';
import { FiltroEstado } from '../../../core/models/pagina.model';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { Area } from '../area.model';
import { AreaService } from '../area.service';

@Component({
  selector: 'app-gestion-areas',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal, Paginador],
  templateUrl: './gestion-areas.html',
})
export class GestionAreas implements OnInit {
  private readonly areaService = inject(AreaService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;

  protected listaAreas = signal<Area[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  protected filtro = signal<string>('');
  protected estado = signal<FiltroEstado>(1);

  protected areaEditada = signal<Area | null>(null); // null = adicionar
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
    this.cargarAreas();
  }

  // ---------- listado ----------

  cargarAreas(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.areaService.listar(this.filtro(), this.estado(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarAreas(resultado.pagina - 1);
          return;
        }
        this.listaAreas.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaAreas.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para gestionar áreas.' : 'No se pudo cargar la lista de áreas.');
      }
    });
  }

  protected buscar(event: Event): void {
    this.filtro.set((event.target as HTMLInputElement).value);
    this.cargarAreas(0);
  }

  protected cambiarEstado(estado: FiltroEstado): void {
    this.estado.set(estado);
    this.cargarAreas(0);
  }

  protected irAPagina(pagina: number): void {
    this.cargarAreas(pagina);
  }


  protected nuevaArea(): void {
    this.abrirModal(null);
  }

  protected modificar(area: Area): void {
    this.abrirModal(area);
  }

  protected guardar(): void {
    if (this.nombre.invalid) {
      this.nombre.markAsTouched();
      return;
    }
    const area = this.areaEditada();
    const pregunta = area ? '¿Seguro de modificar los datos del área?' : '¿Seguro de guardar los datos del área?';
    this.confirmacion.abrir(pregunta, () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const nombre = (this.nombre.value ?? '').trim();
    const area = this.areaEditada();
    const peticion: Observable<Area> = area
      ? this.areaService.actualizar(area.coda, nombre)
      : this.areaService.crear(nombre);

    this.guardando.set(true);
    this.errorModal.set('');
    peticion.subscribe({
      next: (resultado) => {
        console.log('Área guardada con éxito:', resultado);
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarAreas();
      },
      error: (err) => {
        console.error('Error al guardar el área:', err);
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

  protected eliminar(area: Area): void {
    this.confirmacion.abrir('¿Seguro de Eliminar el Área?', () => {
      this.areaService.eliminar(area.coda).subscribe({
        next: () => this.cargarAreas(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo eliminar el área.')
      });
    });
  }

  protected habilitar(area: Area): void {
    this.confirmacion.abrir('¿Seguro de Habilitar el Área?', () => {
      this.areaService.habilitar(area.coda).subscribe({
        next: () => this.cargarAreas(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo habilitar el área.')
      });
    });
  }

  private abrirModal(area: Area | null): void {
    this.areaEditada.set(area);
    this.errorModal.set('');
    this.guardando.set(false);
    this.nombre.reset(area?.nombre ?? '');
    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }
}
