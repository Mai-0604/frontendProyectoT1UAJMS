import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import * as bootstrap from 'bootstrap';
import { FiltroEstado } from '../../../core/models/pagina.model';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { Menu } from '../menu.model';
import { MenuService } from '../menu.service';

@Component({
  selector: 'app-gestion-menus',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal, Paginador],
  templateUrl: './gestion-menus.html',
})
export class GestionMenus implements OnInit {
  private readonly menuService = inject(MenuService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;

  protected listaMenus = signal<Menu[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  protected filtro = signal<string>('');
  protected estado = signal<FiltroEstado>(1);

  protected menuEditado = signal<Menu | null>(null); // null = adicionar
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
    this.cargarMenus();
  }

  // ---------- listado ----------

  cargarMenus(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.menuService.listar(this.filtro(), this.estado(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarMenus(resultado.pagina - 1);
          return;
        }
        this.listaMenus.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaMenus.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para gestionar menús.' : 'No se pudo cargar la lista de menús.');
      }
    });
  }

  protected buscar(event: Event): void {
    this.filtro.set((event.target as HTMLInputElement).value);
    this.cargarMenus(0);
  }

  protected cambiarEstado(estado: FiltroEstado): void {
    this.estado.set(estado);
    this.cargarMenus(0);
  }

  protected irAPagina(pagina: number): void {
    this.cargarMenus(pagina);
  }


  protected nuevoMenu(): void {
    this.abrirModal(null);
  }

  protected modificar(menu: Menu): void {
    this.abrirModal(menu);
  }

  protected guardar(): void {
    if (this.nombre.invalid) {
      this.nombre.markAsTouched();
      return;
    }
    const pregunta = this.menuEditado() ? '¿Seguro de modificar los datos del Menú?' : '¿Seguro de guardar los datos del Menú?';
    this.confirmacion.abrir(pregunta, () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const nombre = (this.nombre.value ?? '').trim();
    const menu = this.menuEditado();
    const peticion: Observable<Menu> = menu
      ? this.menuService.actualizar(menu.codm, nombre)
      : this.menuService.crear(nombre);

    this.guardando.set(true);
    this.errorModal.set('');
    peticion.subscribe({
      next: (resultado) => {
        console.log('Menú guardado con éxito:', resultado);
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarMenus();
      },
      error: (err) => {
        console.error('Error al guardar el menú:', err);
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


  protected eliminar(menu: Menu): void {
    this.confirmacion.abrir('¿Seguro de Eliminar datos del MENÚ?', () => {
      this.menuService.eliminar(menu.codm).subscribe({
        next: () => this.cargarMenus(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo eliminar el menú.')
      });
    });
  }

  protected habilitar(menu: Menu): void {
    this.confirmacion.abrir('¿Seguro de HABILITAR datos del MENÚ?', () => {
      this.menuService.habilitar(menu.codm).subscribe({
        next: () => this.cargarMenus(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo habilitar el menú.')
      });
    });
  }

  private abrirModal(menu: Menu | null): void {
    this.menuEditado.set(menu);
    this.errorModal.set('');
    this.guardando.set(false);
    this.nombre.reset(menu?.nombre ?? '');
    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }
}
