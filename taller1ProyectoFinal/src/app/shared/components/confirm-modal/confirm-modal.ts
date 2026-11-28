import { Component, ElementRef, ViewChild, signal } from '@angular/core';
import * as bootstrap from 'bootstrap';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [],
  templateUrl: './confirm-modal.html',
  styleUrl: './confirm-modal.css',
})
export class ConfirmModal {
  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;

  protected pregunta = signal<string>('');
  private alAceptar: (() => void) | null = null;

  abrir(pregunta: string, alAceptar: () => void): void {
    this.pregunta.set(pregunta);
    this.alAceptar = alAceptar;
    bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement, { backdrop: 'static' }).show();
  }

  confirmarCancelar(hayCambios: boolean, cerrar: () => void): void {
    if (!hayCambios) {
      cerrar();
      return;
    }
    this.abrir('¿Seguro que desea cancelar? Se perderán los datos ingresados.', cerrar);
  }

  protected aceptar(): void {
    const accion = this.alAceptar;
    this.cerrar();
    accion?.();
  }

  protected cerrar(): void {
    this.alAceptar = null;
    bootstrap.Modal.getInstance(this.modalElement.nativeElement)?.hide();
  }
}
