import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import * as bootstrap from 'bootstrap';
import { FiltroEstado } from '../../../core/models/pagina.model';
import { Opcion } from '../../../core/models/opcion.model';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { fechaCorta } from '../../../shared/utils/fechas';
import { FiltrosTexto, OpcionesTexto, TextoDetalle, TextoFila, TextoRequest, TipoOpcion } from '../texto.model';
import { TextoService } from '../texto.service';

function alMenosUnAutor(control: AbstractControl): ValidationErrors | null {
  const valores = (control as FormArray).controls.map(c => c.value).filter(v => v !== null && v !== '');
  return valores.length === 0 ? { sinAutores: true } : null;
}

const TAMANIO_MAXIMO_DOCUMENTO = 20 * 1024 * 1024; // 20 MB

@Component({
  selector: 'app-gestion-textos',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal, Paginador],
  templateUrl: './gestion-textos.html',
})
export class GestionTextos implements OnInit {
  private readonly textoService = inject(TextoService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;
  @ViewChild('modalDetalle') modalDetalle!: ElementRef<HTMLDivElement>;
  @ViewChild('archivoDocumento') archivoDocumento?: ElementRef<HTMLInputElement>;

  protected listaTextos = signal<TextoFila[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  protected filtros = signal<FiltrosTexto>({ filtro: '', code: 0, coda: 0, codtipo: 0, estado: 1 });
  protected opciones = signal<OpcionesTexto>({ areas: [], editoriales: [], tipos: [], autores: [] });

  protected textoEditado = signal<TextoDetalle | null>(null); // null = adicionar
  protected areasForm = signal<Opcion[]>([]);
  protected editorialesForm = signal<Opcion[]>([]);
  protected tiposForm = signal<TipoOpcion[]>([]);
  protected autoresForm = signal<Opcion[]>([]);
  protected documentoNuevo = signal<File | null>(null);
  protected errorModal = signal<string>('');
  protected guardando = signal<boolean>(false);
  private datosIniciales = '';

  // V: ver / imprimir
  protected textoDetalle = signal<TextoDetalle | null>(null);

  protected readonly fechaCorta = fechaCorta;

  regForm = new FormGroup({
    titulo: new FormControl('', [Validators.required, Validators.maxLength(150)]),
    isbn: new FormControl('', [Validators.maxLength(20)]),
    edicion: new FormControl<number | null>(null, [Validators.min(1)]),
    fechapub: new FormControl<string | null>(null),
    coda: new FormControl<number | null>(null, [Validators.required]),
    code: new FormControl<number | null>(null, [Validators.required]),
    codtipo: new FormControl<number | null>(null, [Validators.required]),
    resumen: new FormControl('', [Validators.maxLength(1000)]),
    autores: new FormArray<FormControl<number | null>>([], [alMenosUnAutor]),
  });

  get autores(): FormArray<FormControl<number | null>> {
    return this.regForm.controls.autores;
  }

  ngOnInit(): void {
    this.cargarOpciones();
    this.cargarTextos();
  }

  // ---------- listado ----------

  private cargarOpciones(): void {
    this.textoService.opciones().subscribe({
      next: (opciones) => this.opciones.set(opciones),
      error: (err) => console.log('Error al obtener las listas de textos', err)
    });
  }

  cargarTextos(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.textoService.listar(this.filtros(), pagina).subscribe({
      next: (resultado) => {
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarTextos(resultado.pagina - 1);
          return;
        }
        this.listaTextos.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaTextos.set([]);
        this.mensajeError.set(err.status === 403 ? 'No tiene permisos para gestionar textos.' : 'No se pudo cargar la lista de textos.');
      }
    });
  }

  protected buscar(event: Event): void {
    this.cambiarFiltro({ filtro: (event.target as HTMLInputElement).value });
  }

  protected cambiarCombo(campo: 'code' | 'coda' | 'codtipo', event: Event): void {
    this.cambiarFiltro({ [campo]: Number((event.target as HTMLSelectElement).value) });
  }

  protected cambiarEstado(estado: FiltroEstado): void {
    this.cambiarFiltro({ estado });
  }

  private cambiarFiltro(cambio: Partial<FiltrosTexto>): void {
    this.filtros.update(f => ({ ...f, ...cambio }));
    this.cargarTextos(0);
  }

  protected irAPagina(pagina: number): void {
    this.cargarTextos(pagina);
  }


  protected nuevoTexto(): void {
    this.abrirModal(null);
  }

  protected modificar(texto: TextoFila): void {
    this.textoService.obtener(texto.codt).subscribe({
      next: (datos) => this.abrirModal(datos),
      error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo obtener el texto.')
    });
  }

  // Tipo marcado en los Radio Button
  protected tipoSeleccionado(): TipoOpcion | undefined {
    return this.tiposForm().find(t => t.codtipo === this.regForm.controls.codtipo.value);
  }

  // Si el tipo tiene SW = 1 se muestra "Documento Digital"
  protected requiereDocumento(): boolean {
    return this.tipoSeleccionado()?.sw === 1;
  }

  // Documento que ya tiene el texto (solo si sigue con un tipo que pide documento)
  protected documentoActual(): string | null {
    return this.requiereDocumento() ? this.textoEditado()?.docum ?? null : null;
  }

  protected seleccionarDocumento(event: Event): void {
    const archivo = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.errorModal.set('');
    if (archivo && !archivo.name.toLowerCase().endsWith('.pdf')) {
      this.errorModal.set('El documento digital debe ser un archivo PDF.');
      this.limpiarArchivo();
      return;
    }
    if (archivo && archivo.size > TAMANIO_MAXIMO_DOCUMENTO) {
      this.errorModal.set('El documento digital no debe superar los 20 MB.');
      this.limpiarArchivo();
      return;
    }
    this.documentoNuevo.set(archivo);
  }

  protected agregarAutor(): void {
    this.autores.push(new FormControl<number | null>(null));
  }

  protected quitarAutor(indice: number): void {
    this.autores.removeAt(indice);
    this.autores.markAsTouched();
  }

  // En cada fila no se repiten los autores ya elegidos en otras filas
  protected autoresDisponibles(indice: number): Opcion[] {
    const elegidos = this.autores.controls
      .filter((_, i) => i !== indice)
      .map(c => c.value);
    return this.autoresForm().filter(a => !elegidos.includes(a.codigo));
  }

  protected guardar(): void {
    this.errorModal.set('');
    if (this.regForm.invalid) {
      this.regForm.markAllAsTouched();
      return;
    }
    if (this.requiereDocumento() && !this.documentoNuevo() && !this.documentoActual()) {
      this.errorModal.set('Debe subir el documento digital para el tipo "' + this.tipoSeleccionado()?.nombre + '".');
      return;
    }
    const pregunta = this.textoEditado() ? '¿Seguro de modificar los datos del Texto?' : '¿Seguro de guardar los datos del Texto?';
    this.confirmacion.abrir(pregunta, () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const v = this.regForm.getRawValue();
    const datos: TextoRequest = {
      titulo: (v.titulo ?? '').trim(),
      resumen: v.resumen?.trim() || null,
      isbn: v.isbn?.trim() || null,
      edicion: v.edicion || null,
      fechapub: v.fechapub || null,
      coda: v.coda!,
      code: v.code!,
      codtipo: v.codtipo!,
      autores: v.autores.filter((c): c is number => c !== null),
    };
    const documento = this.requiereDocumento() ? this.documentoNuevo() : null;
    const texto = this.textoEditado();
    const peticion: Observable<TextoDetalle> = texto
      ? this.textoService.actualizar(texto.codt, datos, documento)
      : this.textoService.crear(datos, documento);

    this.guardando.set(true);
    this.errorModal.set('');
    peticion.subscribe({
      next: (resultado) => {
        console.log('Texto guardado con éxito:', resultado);
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarTextos();
      },
      error: (err) => {
        console.error('Error al guardar el texto:', err);
        this.guardando.set(false);
        this.errorModal.set(err.error?.message ?? 'No se pudo guardar. Intente nuevamente.');
      }
    });
  }

  protected cancelar(): void {
    if (this.guardando()) {
      return;
    }
    // También cuenta como dato ingresado haber elegido un documento digital (PDF)
    const hayCambios = huellaFormulario(this.regForm.getRawValue()) !== this.datosIniciales
      || this.documentoNuevo() !== null;
    this.confirmacion.confirmarCancelar(hayCambios, () => this.cerrarModal());
  }

  protected cerrarModal(): void {
    bootstrap.Modal.getInstance(this.modalElement.nativeElement)?.hide();
  }


  protected eliminar(texto: TextoFila): void {
    this.confirmacion.abrir('¿Seguro de Eliminar Datos del Texto?', () => {
      this.textoService.eliminar(texto.codt).subscribe({
        next: () => this.cargarTextos(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo eliminar el texto.')
      });
    });
  }

  protected habilitar(texto: TextoFila): void {
    this.confirmacion.abrir('¿Seguro de Habilitar el Texto?', () => {
      this.textoService.habilitar(texto.codt).subscribe({
        next: () => this.cargarTextos(),
        error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo habilitar el texto.')
      });
    });
  }

  // ---------- V: ver / imprimir ----------

  protected ver(texto: TextoFila): void {
    this.textoService.obtener(texto.codt).subscribe({
      next: (datos) => {
        this.textoDetalle.set(datos);
        bootstrap.Modal.getOrCreateInstance(this.modalDetalle.nativeElement).show();
      },
      error: (err) => this.mensajeError.set(err.error?.message ?? 'No se pudo obtener el texto.')
    });
  }

  protected urlDocumento(nombre: string): string {
    return this.textoService.urlDocumento(nombre);
  }

  protected nombresAutores(texto: TextoDetalle): string {
    return texto.autores.map(a => a.nombre).join('; ');
  }

  protected imprimir(): void {
    window.print();
  }

  protected cerrarDetalle(): void {
    bootstrap.Modal.getInstance(this.modalDetalle.nativeElement)?.hide();
  }

  // ---------- helpers ----------

  protected campoInvalido(campo: 'titulo' | 'isbn' | 'edicion' | 'coda' | 'code' | 'codtipo' | 'resumen'): boolean {
    const control = this.regForm.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  private abrirModal(texto: TextoDetalle | null): void {
    const op = this.opciones();
    // Si el texto tiene un área, editorial, tipo o autor dado de baja, igual se muestra en su lista
    this.areasForm.set(this.conActual(op.areas, texto ? { codigo: texto.coda, nombre: texto.area } : null));
    this.editorialesForm.set(this.conActual(op.editoriales, texto ? { codigo: texto.code, nombre: texto.editorial } : null));
    const tipos = [...op.tipos];
    if (texto?.codtipo && !tipos.some(t => t.codtipo === texto.codtipo)) {
      tipos.push({ codtipo: texto.codtipo, nombre: texto.tipo + ' (de baja)', sw: texto.sw });
    }
    this.tiposForm.set(tipos);
    let autores = op.autores;
    for (const autor of texto?.autores ?? []) {
      autores = this.conActual(autores, autor);
    }
    this.autoresForm.set(autores);

    this.textoEditado.set(texto);
    this.errorModal.set('');
    this.guardando.set(false);
    this.documentoNuevo.set(null);
    this.limpiarArchivo();

    this.autores.clear();
    const codas = texto?.autores.map(a => a.codigo) ?? [];
    (codas.length ? codas : [null]).forEach(c => this.autores.push(new FormControl<number | null>(c)));

    this.regForm.reset({
      titulo: texto?.titulo ?? '',
      isbn: texto?.isbn ?? '',
      edicion: texto?.edicion ?? null,
      fechapub: texto?.fechapub ?? null,
      coda: texto?.coda ?? null,
      code: texto?.code ?? null,
      codtipo: texto?.codtipo ?? null,
      resumen: texto?.resumen ?? '',
      autores: codas.length ? codas : [null],
    });
    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }

  private conActual(lista: Opcion[], actual: Opcion | null): Opcion[] {
    if (!actual || lista.some(o => o.codigo === actual.codigo)) {
      return lista;
    }
    return [...lista, { codigo: actual.codigo, nombre: actual.nombre + ' (de baja)' }];
  }

  private limpiarArchivo(): void {
    if (this.archivoDocumento) {
      this.archivoDocumento.nativeElement.value = '';
    }
  }
}
