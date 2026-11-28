import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import * as bootstrap from 'bootstrap';
import { FiltroEstado } from '../../../core/models/pagina.model';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { FiltrosTexto, OpcionesTexto, TextoFila } from '../../textos/texto.model';
import { TextoService } from '../../textos/texto.service';
import { Ejemplar } from '../ejemplar.model';
import { EjemplarService } from '../ejemplar.service';

@Component({
  selector: 'app-gestion-ejemplares',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal, Paginador],
  templateUrl: './gestion-ejemplares.html',
})
export class GestionEjemplares implements OnInit {
  private readonly textoService = inject(TextoService);
  private readonly ejemplarService = inject(EjemplarService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;

  // ---- Lista de textos (arriba) ----
  protected listaTextos = signal<TextoFila[]>([]);
  protected paginaTextos = signal<number>(0);
  protected totalPaginasTextos = signal<number>(0);
  protected cargandoTextos = signal<boolean>(false);
  protected filtros = signal<FiltrosTexto>({ filtro: '', code: 0, coda: 0, codtipo: 0, estado: 1 });
  protected opciones = signal<OpcionesTexto>({ areas: [], editoriales: [], tipos: [], autores: [] });
  protected mensajeError = signal<string>('');

  // Texto elegido con el Radio Button: habilita su DETALLE DE EJEMPLARES
  protected textoSeleccionado = signal<TextoFila | null>(null);

  protected listaEjemplares = signal<Ejemplar[]>([]);
  protected paginaEjemplares = signal<number>(0);
  protected totalPaginasEjemplares = signal<number>(0);
  protected cargandoEjemplares = signal<boolean>(false);
  protected estadoEjemplares = signal<FiltroEstado>(1);
  protected mensajeErrorDetalle = signal<string>('');

  protected ejemplarEditado = signal<Ejemplar | null>(null); // null = adicionar
  protected errorModal = signal<string>('');
  protected guardando = signal<boolean>(false);
  private datosIniciales = '';
  regForm = new FormGroup({
    codinv: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
  });

  get codinv(): FormControl<number | null> {
    return this.regForm.controls.codinv;
  }

  ngOnInit(): void {
    this.textoService.opciones().subscribe({
      next: (opciones) => this.opciones.set(opciones),
      error: (err) => console.log('Error al obtener las listas de textos', err)
    });
    this.cargarTextos();
  }

  // ---------- lista de textos ----------

  cargarTextos(pagina = this.paginaTextos()): void {
    this.cargandoTextos.set(true);
    this.mensajeError.set('');
    this.textoService.listar(this.filtros(), pagina).subscribe({
      next: (resultado) => {
        this.listaTextos.set(resultado.contenido);
        this.paginaTextos.set(resultado.pagina);
        this.totalPaginasTextos.set(resultado.totalPaginas);
        this.cargandoTextos.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargandoTextos.set(false);
        this.listaTextos.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para gestionar ejemplares.' : 'No se pudo cargar la lista de textos.');
      }
    });
  }

  protected buscar(event: Event): void {
    this.cambiarFiltro({ filtro: (event.target as HTMLInputElement).value });
  }

  protected cambiarCombo(campo: 'code' | 'coda' | 'codtipo', event: Event): void {
    this.cambiarFiltro({ [campo]: Number((event.target as HTMLSelectElement).value) });
  }

  protected cambiarEstadoTextos(estado: FiltroEstado): void {
    this.cambiarFiltro({ estado });
  }

  private cambiarFiltro(cambio: Partial<FiltrosTexto>): void {
    this.filtros.update(f => ({ ...f, ...cambio }));
    this.cargarTextos(0);
  }

  protected irAPaginaTextos(pagina: number): void {
    this.cargarTextos(pagina);
  }

  // Radio Button del texto: se refresca su detalle de ejemplares
  protected seleccionarTexto(texto: TextoFila): void {
    this.textoSeleccionado.set(texto);
    this.cargarEjemplares(0);
  }


  cargarEjemplares(pagina = this.paginaEjemplares()): void {
    const texto = this.textoSeleccionado();
    if (!texto) {
      return;
    }
    this.cargandoEjemplares.set(true);
    this.mensajeErrorDetalle.set('');
    this.ejemplarService.listar(texto.codt, this.estadoEjemplares(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarEjemplares(resultado.pagina - 1);
          return;
        }
        this.listaEjemplares.set(resultado.contenido);
        this.paginaEjemplares.set(resultado.pagina);
        this.totalPaginasEjemplares.set(resultado.totalPaginas);
        this.cargandoEjemplares.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargandoEjemplares.set(false);
        this.listaEjemplares.set([]);
        this.mensajeErrorDetalle.set(err.error?.message ?? 'No se pudo cargar la lista de ejemplares.');
      }
    });
  }

  protected cambiarEstadoEjemplares(estado: FiltroEstado): void {
    this.estadoEjemplares.set(estado);
    this.cargarEjemplares(0);
  }

  protected irAPaginaEjemplares(pagina: number): void {
    this.cargarEjemplares(pagina);
  }


  protected nuevoEjemplar(): void {
    if (!this.textoSeleccionado()) {
      this.mensajeErrorDetalle.set('Seleccione un texto para agregar ejemplares.');
      return;
    }
    this.abrirModal(null);
  }

  protected modificar(ejemplar: Ejemplar): void {
    this.abrirModal(ejemplar);
  }

  protected guardar(): void {
    if (this.codinv.invalid) {
      this.codinv.markAsTouched();
      return;
    }
    const pregunta = this.ejemplarEditado() ? '¿Seguro de modificar el Nro. de inventario?' : '¿Seguro de guardar el Ejemplar?';
    this.confirmacion.abrir(pregunta, () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const codinv = Number(this.codinv.value);
    const ejemplar = this.ejemplarEditado();
    const peticion: Observable<Ejemplar> = ejemplar
      ? this.ejemplarService.modificar(ejemplar.codinv, codinv)
      : this.ejemplarService.crear(this.textoSeleccionado()!.codt, codinv);

    this.guardando.set(true);
    this.errorModal.set('');
    peticion.subscribe({
      next: (resultado) => {
        console.log('Ejemplar guardado con éxito:', resultado);
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarEjemplares();
      },
      error: (err) => {
        // Ej.: Nro. de inventario repetido: se comunica al usuario
        console.error('Error al guardar el ejemplar:', err);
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


  protected eliminar(ejemplar: Ejemplar): void {
    this.confirmacion.abrir('¿Seguro de Eliminar el Ejemplar?', () => {
      this.ejemplarService.eliminar(ejemplar.codinv).subscribe({
        next: () => this.cargarEjemplares(),
        error: (err) => this.mensajeErrorDetalle.set(err.error?.message ?? 'No se pudo eliminar el ejemplar.')
      });
    });
  }

  protected habilitar(ejemplar: Ejemplar): void {
    this.confirmacion.abrir('¿Seguro de Habilitar el Ejemplar?', () => {
      this.ejemplarService.habilitar(ejemplar.codinv).subscribe({
        next: () => this.cargarEjemplares(),
        error: (err) => this.mensajeErrorDetalle.set(err.error?.message ?? 'No se pudo habilitar el ejemplar.')
      });
    });
  }

  private abrirModal(ejemplar: Ejemplar | null): void {
    this.ejemplarEditado.set(ejemplar);
    this.errorModal.set('');
    this.guardando.set(false);
    this.codinv.reset(null);
    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }
}
