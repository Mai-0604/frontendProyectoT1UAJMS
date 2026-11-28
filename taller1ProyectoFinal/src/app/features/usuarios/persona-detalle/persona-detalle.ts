import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import * as bootstrap from 'bootstrap';
import { FOTO_POR_DEFECTO, urlFoto } from '../../../core/config/api.config';
import { Persona, apellidosYNombres } from '../persona.model';
import { PersonaService } from '../persona.service';

@Component({
  selector: 'app-persona-detalle',
  standalone: true,
  imports: [],
  templateUrl: './persona-detalle.html',
  styleUrl: './persona-detalle.css',
})
export class PersonaDetalle {
  private readonly personaService = inject(PersonaService);

  @ViewChild('modalElement') modalElement!: ElementRef<HTMLDivElement>;

  protected persona = signal<Persona | null>(null);
  protected foto = signal<string>(FOTO_POR_DEFECTO);
  protected readonly apellidosYNombres = apellidosYNombres;

  abrir(codper: number): void {
    this.personaService.obtener(codper).subscribe({
      next: (persona) => {
        this.persona.set(persona);
        this.foto.set(urlFoto(persona.foto));
        bootstrap.Modal.getOrCreateInstance(this.modalElement.nativeElement).show();
      },
      error: (err) => {
        console.error('Error al obtener la persona:', err);
      }
    });
  }

  protected imprimir(): void {
    window.print();
  }

  protected cerrar(): void {
    bootstrap.Modal.getInstance(this.modalElement.nativeElement)?.hide();
  }

  protected usarFotoPorDefecto(): void {
    this.foto.set(FOTO_POR_DEFECTO);
  }
}
