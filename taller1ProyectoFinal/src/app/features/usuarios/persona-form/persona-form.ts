import { Component, ElementRef, EventEmitter, Output, ViewChild, inject, signal } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Observable, of, switchMap } from 'rxjs';
import * as bootstrap from 'bootstrap';
import { urlFoto } from '../../../core/config/api.config';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { validarFoto } from '../../../shared/utils/validar-foto';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Persona, PersonaRequest } from '../persona.model';
import { PersonaService } from '../persona.service';

type ModoFormulario = 'nuevo' | 'modificar';

// Debe tener al menos un apellido: solo paterno, solo materno o ambos
function alMenosUnApellido(grupo: AbstractControl): ValidationErrors | null {
  const ap = (grupo.get('ap')?.value ?? '').trim();
  const am = (grupo.get('am')?.value ?? '').trim();
  return ap === '' && am === '' ? { sinApellido: true } : null;
}

@Component({
  selector: 'app-persona-form',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal],
  templateUrl: './persona-form.html',
  styleUrl: './persona-form.css',
})
export class PersonaForm {
  private readonly personaService = inject(PersonaService);

  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;
  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('inputFoto') inputFoto!: ElementRef<HTMLInputElement>;

  @Output() guardado = new EventEmitter<void>();

  protected modo = signal<ModoFormulario>('nuevo');
  protected codper = signal<number>(0);
  protected fotoActual = signal<string>(urlFoto(null));
  protected archivo = signal<File | null>(null);
  protected mensajeError = signal<string>('');
  protected guardando = signal<boolean>(false);
  private datosIniciales = '';
  private fotoInicial = '';

  regForm = new FormGroup({
    ci: new FormControl('', [Validators.pattern(/^\d{1,9}$/)]),
    nombre: new FormControl('', [Validators.required, Validators.maxLength(60)]),
    ap: new FormControl('', [Validators.maxLength(40)]),
    am: new FormControl('', [Validators.maxLength(40)]),
    genero: new FormControl('', [Validators.required]),
    tipoper: new FormControl('', [Validators.required]),
    telefonos: new FormArray<FormControl<string | null>>([]),
  }, { validators: alMenosUnApellido });

  get telefonos(): FormArray<FormControl<string | null>> {
    return this.regForm.controls.telefonos;
  }

  // Muestra el aviso cuando el usuario ya tocó algún apellido (o intentó guardar)
  protected faltaApellido(): boolean {
    const { ap, am } = this.regForm.controls;
    return this.regForm.hasError('sinApellido') && (ap.touched || ap.dirty || am.touched || am.dirty);
  }

  // ---------- abrir ----------

  abrirNuevo(): void {
    this.prepararFormulario('nuevo');
    this.fotoActual.set(urlFoto(null));
    this.mostrar();
  }

  abrirModificar(codper: number): void {
    this.prepararFormulario('modificar');
    this.codper.set(codper);
    this.personaService.obtener(codper).subscribe({
      next: (persona) => {
        this.cargarPersona(persona);
        this.mostrar();
      },
      error: (err) => {
        console.error('Error al obtener la persona:', err);
      }
    });
  }

  // ---------- teléfonos ----------

  // Botón + : ingresa otro teléfono
  agregarTelefono(numero = ''): void {
    this.telefonos.push(new FormControl(numero, [Validators.maxLength(20), Validators.pattern(/^[0-9+\-\s]*$/)]));
  }

  quitarTelefono(indice: number): void {
    this.telefonos.removeAt(indice);
  }

  // ---------- foto (Browse) ----------

  protected seleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    this.mensajeError.set('');
    if (!archivo) {
      return;
    }
    const error = validarFoto(archivo);
    if (error) {
      this.mensajeError.set(error);
      input.value = '';
      return;
    }
    this.archivo.set(archivo);
    this.fotoActual.set(URL.createObjectURL(archivo)); // vista previa
  }

  protected usarFotoPorDefecto(): void {
    this.fotoActual.set(urlFoto(null));
  }

  // ---------- guardar / modificar ----------

  guardar(): void {
    if (this.regForm.invalid) {
      this.regForm.markAllAsTouched();
      return;
    }
    const pregunta = this.modo() === 'nuevo'
      ? '¿Seguro de guardar los datos de la persona?'
      : '¿Seguro de modificar los datos de la persona?';
    this.confirmacion.abrir(pregunta, () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const datos = this.construirDatos();
    const peticion: Observable<Persona> = this.modo() === 'nuevo'
      ? this.personaService.crear(datos)
      : this.personaService.actualizar(this.codper(), datos);

    this.guardando.set(true);
    this.mensajeError.set('');

    // Primero se guardan los datos; si se eligió foto, se envía después
    peticion.pipe(
      switchMap((persona) => {
        const archivo = this.archivo();
        return archivo ? this.personaService.subirFoto(persona.codper, archivo) : of(persona);
      })
    ).subscribe({
      next: (persona) => {
        console.log('Persona guardada con éxito:', persona);
        this.guardando.set(false);
        this.cerrar();
        this.guardado.emit();
      },
      error: (err) => {
        console.error('Error al guardar la persona:', err);
        this.guardando.set(false);
        this.mensajeError.set(err.error?.message ?? 'No se pudo guardar. Intente nuevamente.');
      }
    });
  }

  protected cancelar(): void {
    if (this.guardando()) {
      return;
    }
    const hayCambios = huellaFormulario(this.regForm.getRawValue()) !== this.datosIniciales
      || this.archivo() !== null
      || this.fotoActual() !== this.fotoInicial;
    this.confirmacion.confirmarCancelar(hayCambios, () => this.cerrar());
  }

  cerrar(): void {
    bootstrap.Modal.getInstance(this.modalElement.nativeElement)?.hide();
  }

  // ---------- helpers ----------

  protected campoInvalido(campo: 'ci' | 'nombre' | 'ap' | 'am' | 'genero' | 'tipoper'): boolean {
    const control = this.regForm.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  private prepararFormulario(modo: ModoFormulario): void {
    this.modo.set(modo);
    this.codper.set(0);
    this.archivo.set(null);
    this.mensajeError.set('');
    this.guardando.set(false);
    this.regForm.reset({ ci: '', nombre: '', ap: '', am: '', genero: '', tipoper: '' });
    this.telefonos.clear();
    if (this.inputFoto) {
      this.inputFoto.nativeElement.value = '';
    }
  }

  private cargarPersona(persona: Persona): void {
    this.regForm.patchValue({
      ci: persona.ci != null ? String(persona.ci) : '',
      nombre: persona.nombre,
      ap: persona.ap ?? '',
      am: persona.am ?? '',
      genero: persona.genero,
      tipoper: persona.tipoper,
    });
    persona.telefonos.forEach(numero => this.agregarTelefono(numero));
    this.fotoActual.set(urlFoto(persona.foto));
  }

  private construirDatos(): PersonaRequest {
    const valores = this.regForm.getRawValue();
    return {
      ci: valores.ci ? Number(valores.ci) : null,
      nombre: (valores.nombre ?? '').trim(),
      ap: valores.ap?.trim() || null,
      am: valores.am?.trim() || null,
      genero: valores.genero ?? '',
      tipoper: valores.tipoper ?? '',
      telefonos: (valores.telefonos ?? [])
        .map(numero => (numero ?? '').trim())
        .filter(numero => numero !== ''),
    };
  }

  private mostrar(): void {
    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    this.fotoInicial = this.fotoActual();
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }
}
