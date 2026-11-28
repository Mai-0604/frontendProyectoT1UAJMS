import { Component, ElementRef, EventEmitter, Output, ViewChild, inject, signal } from '@angular/core';
import * as bootstrap from 'bootstrap';
import { Auth } from '../../../core/services/auth';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { validarFoto } from '../../../shared/utils/validar-foto';

@Component({
  selector: 'app-cambiar-foto',
  standalone: true,
  imports: [ConfirmModal],
  templateUrl: './cambiar-foto.html',
  styleUrl: './cambiar-foto.css',
})
export class CambiarFoto {
  private readonly authService = inject(Auth);

  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;
  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('inputFoto') inputFoto!: ElementRef<HTMLInputElement>;

  // Devuelve el nombre del archivo guardado para actualizar la foto en pantalla
  @Output() fotoCambiada = new EventEmitter<string | null>();

  protected archivo = signal<File | null>(null);
  protected mensajeError = signal<string>('');
  protected guardando = signal<boolean>(false);

  abrir(): void {
    this.archivo.set(null);
    this.mensajeError.set('');
    this.guardando.set(false);
    this.inputFoto.nativeElement.value = '';
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static', keyboard: false }).show();
  }

  // Browse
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
      this.archivo.set(null);
      return;
    }
    this.archivo.set(archivo);
  }

  // Modificar
  protected modificar(): void {
    if (!this.archivo()) {
      this.mensajeError.set('Seleccione una foto con el botón Browse.');
      return;
    }
    this.confirmacion.abrir('¿Seguro de modificar la foto?', () => this.enviarFoto());
  }

  private enviarFoto(): void {
    const archivo = this.archivo();
    if (!archivo) {
      return;
    }
    this.guardando.set(true);
    this.authService.subirMiFoto(archivo).subscribe({
      next: (perfil) => {
        console.log('Foto modificada con éxito:', perfil);
        this.guardando.set(false);
        this.cerrar();
        this.fotoCambiada.emit(perfil.foto);
      },
      error: (err) => {
        console.error('Error al modificar la foto:', err);
        this.guardando.set(false);
        this.mensajeError.set(err.error?.message ?? 'No se pudo modificar la foto.');
      }
    });
  }

  protected cancelar(): void {
    if (this.guardando()) {
      return;
    }
    this.confirmacion.confirmarCancelar(this.archivo() !== null, () => this.cerrar());
  }

  protected cerrar(): void {
    bootstrap.Modal.getInstance(this.modalElement.nativeElement)?.hide();
  }
}
