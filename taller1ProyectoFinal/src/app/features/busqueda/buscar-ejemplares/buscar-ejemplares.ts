import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { OpcionesTexto } from '../../textos/texto.model';
import { FiltrosBusqueda, ResultadoBusqueda } from '../busqueda.model';
import { BusquedaService } from '../busqueda.service';

@Component({
  selector: 'app-buscar-ejemplares',
  standalone: true,
  imports: [RouterLink, Paginador],
  templateUrl: './buscar-ejemplares.html',
})
export class BuscarEjemplares implements OnInit {
  private readonly busquedaService = inject(BusquedaService);

  protected opciones = signal<OpcionesTexto>({ areas: [], editoriales: [], tipos: [], autores: [] });
  protected filtros = signal<FiltrosBusqueda>({ titulo: '', autor: '', coda: 0, code: 0, codtipo: 0 });

  // Resultados de Búsqueda
  protected resultados = signal<ResultadoBusqueda[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');
  // La caja de resultados queda vacía hasta que se realiza una búsqueda
  protected busquedaRealizada = signal<boolean>(false);

  ngOnInit(): void {
    this.busquedaService.opciones().subscribe({
      next: (opciones) => this.opciones.set(opciones),
      error: (err) => console.log('Error al obtener las listas de búsqueda', err)
    });
  }

  buscar(pagina = this.pagina()): void {
    // Sin ningún criterio (p. ej. se borró el título) la caja vuelve a quedar vacía
    if (!this.hayCriterios()) {
      this.limpiarResultados();
      return;
    }
    this.busquedaRealizada.set(true);
    this.cargando.set(true);
    this.mensajeError.set('');
    this.busquedaService.buscar(this.filtros(), pagina).subscribe({
      next: (resultado) => {
        this.resultados.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.resultados.set([]);
        this.mensajeError.set('No se pudo realizar la búsqueda.');
      }
    });
  }

  protected cambiarTexto(campo: 'titulo' | 'autor', event: Event): void {
    this.filtros.update(f => ({ ...f, [campo]: (event.target as HTMLInputElement).value }));
    this.buscar(0);
  }

  // Áreas / Editoriales / Tipos: se ejecuta al elegir una opción
  protected cambiarCombo(campo: 'coda' | 'code' | 'codtipo', event: Event): void {
    this.filtros.update(f => ({ ...f, [campo]: Number((event.target as HTMLSelectElement).value) }));
    this.buscar(0);
  }

  private hayCriterios(): boolean {
    const f = this.filtros();
    return f.titulo.trim() !== '' || f.autor.trim() !== '' || f.coda !== 0 || f.code !== 0 || f.codtipo !== 0;
  }

  private limpiarResultados(): void {
    this.busquedaRealizada.set(false);
    this.cargando.set(false);
    this.mensajeError.set('');
    this.resultados.set([]);
    this.pagina.set(0);
    this.totalPaginas.set(0);
    this.totalElementos.set(0);
  }

  // Número de la fila (#) contando las páginas anteriores
  protected numero(indice: number): number {
    return this.pagina() * 10 + indice + 1;
  }

  protected datos(r: ResultadoBusqueda): string {
    return [r.autores ?? 'Sin autor', r.editorial, r.fecha ?? 's/f', r.area, r.tipo ?? '']
      .filter(parte => parte !== '')
      .join(', ');
  }
}
