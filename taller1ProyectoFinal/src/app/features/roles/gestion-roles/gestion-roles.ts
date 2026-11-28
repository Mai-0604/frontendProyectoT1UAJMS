import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import * as bootstrap from 'bootstrap';
import { FiltroEstado } from '../../../core/models/pagina.model';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { Rol } from '../rol.model';
import { RolService } from '../rol.service';

@Component({
  selector: 'app-gestion-roles',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal, Paginador],
  templateUrl: './gestion-roles.html',
})
export class GestionRoles implements OnInit {
  private readonly rolService = inject(RolService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;

  protected listaRoles = signal<Rol[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  protected filtro = signal<string>('');
  protected estado = signal<FiltroEstado>(1);

  protected rolEditado = signal<Rol | null>(null); // null = adicionar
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
    this.cargarRoles();
  }

  // ---------- listado ----------

  cargarRoles(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.rolService.listar(this.filtro(), this.estado(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarRoles(resultado.pagina - 1);
          return;
        }
        this.listaRoles.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaRoles.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para gestionar roles.' : 'No se pudo cargar la lista de roles.');
      }
    });
  }

  protected buscar(event: Event): void {
    this.filtro.set((event.target as HTMLInputElement).value);
    this.cargarRoles(0);
  }

  protected cambiarEstado(estado: FiltroEstado): void {
    this.estado.set(estado);
    this.cargarRoles(0);
  }

  protected irAPagina(pagina: number): void {
    this.cargarRoles(pagina);
  }


  protected nuevoRol(): void {
    this.abrirModal(null);
  }

  protected modificar(rol: Rol): void {
    this.abrirModal(rol);
  }

  protected guardar(): void {
    if (this.nombre.invalid) {
      this.nombre.markAsTouched();
      return;
    }
    const pregunta = this.rolEditado() ? '¿Seguro de modificar los datos del Rol?' : '¿Seguro de guardar los datos del Rol?';
    this.confirmacion.abrir(pregunta, () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const nombre = (this.nombre.value ?? '').trim();
    const rol = this.rolEditado();
    const peticion: Observable<Rol> = rol
      ? this.rolService.actualizar(rol.codr, nombre)
      : this.rolService.crear(nombre);

    this.guardando.set(true);
    this.errorModal.set('');
    peticion.subscribe({
      next: (resultado) => {
        console.log('Rol guardado con éxito:', resultado);
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarRoles();
      },
      error: (err) => {
        console.error('Error al guardar el rol:', err);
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


  protected eliminar(rol: Rol): void {
    this.confirmacion.abrir('¿Seguro de Eliminar datos del ROL?', () => {
      this.rolService.eliminar(rol.codr).subscribe({
        next: () => this.cargarRoles(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo eliminar el rol.')
      });
    });
  }

  protected habilitar(rol: Rol): void {
    this.confirmacion.abrir('¿Seguro de HABILITAR datos del ROL?', () => {
      this.rolService.habilitar(rol.codr).subscribe({
        next: () => this.cargarRoles(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo habilitar el rol.')
      });
    });
  }

  private abrirModal(rol: Rol | null): void {
    this.rolEditado.set(rol);
    this.errorModal.set('');
    this.guardando.set(false);
    this.nombre.reset(rol?.nombre ?? '');
    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }
}
