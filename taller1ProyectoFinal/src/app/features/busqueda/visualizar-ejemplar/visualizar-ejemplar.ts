import { Component, OnInit, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ResultadoBusqueda } from '../busqueda.model';
import { BusquedaService } from '../busqueda.service';

@Component({
  selector: 'app-visualizar-ejemplar',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './visualizar-ejemplar.html',
})
export class VisualizarEjemplar implements OnInit {
  private readonly busquedaService = inject(BusquedaService);
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);

  protected ejemplar = signal<ResultadoBusqueda | null>(null);
  protected urlVista = signal<SafeResourceUrl | null>(null);
  protected mensajeError = signal<string>('');

  ngOnInit(): void {
    const codt = Number(this.route.snapshot.paramMap.get('codt'));
    this.busquedaService.obtener(codt).subscribe({
      next: (ejemplar) => {
        this.ejemplar.set(ejemplar);
        if (ejemplar.docum) {
          // La dirección es del propio backend (environment): Angular exige marcarla como segura para el <iframe>
          this.urlVista.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.busquedaService.urlDocumento(ejemplar.docum)));
        } else {
          this.mensajeError.set('Este ejemplar no tiene documento digital para visualizar.');
        }
      },
      error: (err) => {
        console.log('Error al obtener el ejemplar', err);
        this.mensajeError.set(err.status === 404 ? 'El ejemplar no existe o fue dado de baja.' : 'No se pudo cargar el ejemplar.');
      }
    });
  }

  protected datos(r: ResultadoBusqueda): string {
    return [r.autores ?? 'Sin autor', r.editorial, r.fecha ?? 's/f', r.area, r.tipo ?? '']
      .filter(parte => parte !== '')
      .join(', ');
  }
}
