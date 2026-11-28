import { Component, EventEmitter, Input, Output } from '@angular/core';

// Paginador compartido de las pantallas de gestión: << 1 2 3 4 5 >>
// Uso: <app-paginador [pagina]="pagina()" [totalPaginas]="totalPaginas()" (cambiarPagina)="irAPagina($event)" />
@Component({
  selector: 'app-paginador',
  standalone: true,
  imports: [],
  templateUrl: './paginador.html',
  styleUrl: './paginador.css',
})
export class Paginador {
  @Input() pagina = 0;         // página actual (empieza en 0)
  @Input() totalPaginas = 0;
  @Output() cambiarPagina = new EventEmitter<number>();

  // Números de página visibles (máximo 5) alrededor de la página actual
  protected get paginasVisibles(): number[] {
    const inicio = Math.max(0, Math.min(this.pagina - 2, this.totalPaginas - 5));
    const fin = Math.min(this.totalPaginas, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  }

  protected ir(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginas && pagina !== this.pagina) {
      this.cambiarPagina.emit(pagina);
    }
  }
}
