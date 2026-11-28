import { Component, ElementRef, EventEmitter, Output, ViewChild, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import * as bootstrap from 'bootstrap';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { huellaFormulario } from '../../../shared/utils/cambios-formulario';
import { Persona, nombreCompleto } from '../persona.model';
import { PersonaService } from '../persona.service';

type ModoAcceso = 'asignar' | 'modificar';

// Password y Repetir Password deben ser iguales
function passwordsIguales(grupo: AbstractControl): ValidationErrors | null {
  const passwd = grupo.get('passwd')?.value;
  const repetir = grupo.get('repetirPasswd')?.value;
  return passwd && repetir && passwd !== repetir ? { noCoinciden: true } : null;
}

@Component({
  selector: 'app-acceso-form',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmModal],
  templateUrl: './acceso-form.html',
  styleUrl: './acceso-form.css',
})
export class AccesoForm {
  private readonly personaService = inject(PersonaService);

  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;
  @ViewChild('confirmacion') confirmacion!: ConfirmModal;

  @Output() guardado = new EventEmitter<void>();

  protected modo = signal<ModoAcceso>('asignar');
  protected persona = signal<Persona | null>(null);
  protected nombrePersona = signal<string>('');
  protected mensajeError = signal<string>('');
  protected guardando = signal<boolean>(false);
  private datosIniciales = '';

  regForm = new FormGroup({
    login: new FormControl('', [Validators.required, Validators.maxLength(15)]),
    passwd: new FormControl('', [Validators.required, Validators.minLength(8)]),
    repetirPasswd: new FormControl('', [Validators.required]),
  }, { validators: passwordsIguales });

  abrir(persona: Persona): void {
    const modo: ModoAcceso = persona.tieneAcceso ? 'modificar' : 'asignar';
    this.modo.set(modo);
    this.persona.set(persona);
    this.nombrePersona.set(nombreCompleto(persona));
    this.mensajeError.set('');
    this.guardando.set(false);
    this.regForm.reset({ login: persona.login ?? '', passwd: '', repetirPasswd: '' });

    if (modo === 'modificar') {
      this.regForm.controls.login.disable();
    } else {
      this.regForm.controls.login.enable();
    }

    this.datosIniciales = huellaFormulario(this.regForm.getRawValue());
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }

  guardar(): void {
    if (this.regForm.invalid) {
      this.regForm.markAllAsTouched();
      return;
    }
    const pregunta = this.modo() === 'asignar'
      ? '¿Seguro de asignar los datos de acceso?'
      : '¿Seguro de modificar el password?';
    this.confirmacion.abrir(pregunta, () => this.enviarDatos());
  }

  private enviarDatos(): void {
    const persona = this.persona();
    if (!persona) {
      return;
    }
    const valores = this.regForm.getRawValue();
    const datos = {
      login: (valores.login ?? '').trim(),
      passwd: valores.passwd ?? '',
      repetirPasswd: valores.repetirPasswd ?? '',
    };
    const peticion = this.modo() === 'asignar'
      ? this.personaService.asignarAcceso(persona.codper, datos)
      : this.personaService.modificarAcceso(persona.codper, datos);

    this.guardando.set(true);
    this.mensajeError.set('');
    peticion.subscribe({
      next: (respuesta) => {
        console.log('Datos de acceso guardados con éxito:', respuesta);
        this.guardando.set(false);
        this.cerrar();
        this.guardado.emit();
      },
      error: (err) => {
        console.error('Error al guardar los datos de acceso:', err);
        this.guardando.set(false);
        this.mensajeError.set(err.error?.message ?? 'No se pudo guardar. Intente nuevamente.');
      }
    });
  }

  protected cancelar(): void {
    if (this.guardando()) {
      return;
    }
    const hayCambios = huellaFormulario(this.regForm.getRawValue()) !== this.datosIniciales;
    this.confirmacion.confirmarCancelar(hayCambios, () => this.cerrar());
  }

  cerrar(): void {
    bootstrap.Modal.getInstance(this.modalElement.nativeElement)?.hide();
  }

  protected campoInvalido(campo: 'login' | 'passwd' | 'repetirPasswd'): boolean {
    const control = this.regForm.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  protected noCoinciden(): boolean {
    const repetir = this.regForm.controls.repetirPasswd;
    return this.regForm.hasError('noCoinciden') && (repetir.touched || repetir.dirty);
  }
}
