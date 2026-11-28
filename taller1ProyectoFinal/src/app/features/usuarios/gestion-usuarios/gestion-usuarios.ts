import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FOTO_POR_DEFECTO, urlFoto } from '../../../core/config/api.config';
import { ConfirmModal } from '../../../shared/components/confirm-modal/confirm-modal';
import { Paginador } from '../../../shared/components/paginador/paginador';
import { AccesoForm } from '../acceso-form/acceso-form';
import { PersonaDetalle } from '../persona-detalle/persona-detalle';
import { PersonaForm } from '../persona-form/persona-form';
import { EstadoFiltro, Persona, TipoFiltro, apellidosYNombres } from '../persona.model';
import { PersonaService } from '../persona.service';

@Component({
  selector: 'app-gestion-usuarios',
  standalone: true,
  imports: [ConfirmModal, Paginador, PersonaForm, AccesoForm, PersonaDetalle],
  templateUrl: './gestion-usuarios.html',
  styleUrl: './gestion-usuarios.css',
})
export class GestionUsuarios implements OnInit {
  private readonly personaService = inject(PersonaService);

  @ViewChild('confirmacion') confirmacion!: ConfirmModal;
  @ViewChild('personaForm') personaForm!: PersonaForm;
  @ViewChild('accesoForm') accesoForm!: AccesoForm;
  @ViewChild('personaDetalle') personaDetalle!: PersonaDetalle;

  protected listaPersonas = signal<Persona[]>([]);
  protected pagina = signal<number>(0);
  protected totalPaginas = signal<number>(0);
  protected totalElementos = signal<number>(0);
  protected cargando = signal<boolean>(false);
  protected mensajeError = signal<string>('');

  protected filtro = signal<string>('');
  protected tipo = signal<TipoFiltro>('T');
  protected estado = signal<EstadoFiltro>(1);

  protected readonly apellidosYNombres = apellidosYNombres;
  protected readonly urlFoto = urlFoto;

  ngOnInit(): void {
    this.cargarPersonas();
  }

  // ---------- listado ----------

  cargarPersonas(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.mensajeError.set('');
    this.personaService.listar(this.filtro(), this.estado(), this.tipo(), pagina).subscribe({
      next: (resultado) => {
        // Si la página quedó vacía (ej. se dio de baja al último de la página), se vuelve a la anterior
        if (resultado.contenido.length === 0 && resultado.pagina > 0) {
          this.cargarPersonas(resultado.pagina - 1);
          return;
        }
        this.listaPersonas.set(resultado.contenido);
        this.pagina.set(resultado.pagina);
        this.totalPaginas.set(resultado.totalPaginas);
        this.totalElementos.set(resultado.totalElementos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.log('Error al conectar con la API', err);
        this.cargando.set(false);
        this.listaPersonas.set([]);
        this.mensajeError.set(err.status === 403
          ? 'No tiene permisos para gestionar usuarios.'
          : 'No se pudo cargar la lista de personas.');
      }
    });
  }

  protected buscar(event: Event): void {
    this.filtro.set((event.target as HTMLInputElement).value);
    this.cargarPersonas(0);
  }

  protected cambiarTipo(event: Event): void {
    this.tipo.set((event.target as HTMLSelectElement).value as TipoFiltro);
    this.cargarPersonas(0);
  }

  protected cambiarEstado(estado: EstadoFiltro): void {
    this.estado.set(estado);
    this.cargarPersonas(0);
  }

  protected irAPagina(pagina: number): void {
    if (pagina >= 0 && pagina < this.totalPaginas() && pagina !== this.pagina()) {
      this.cargarPersonas(pagina);
    }
  }

  // ---------- acciones de cada fila ----------

  protected nuevaPersona(): void {
    this.personaForm.abrirNuevo();
  }

  protected modificar(persona: Persona): void {
    this.personaForm.abrirModificar(persona.codper);
  }

  protected eliminar(persona: Persona): void {
    this.confirmacion.abrir('¿Seguro de Eliminar Datos de la Persona?', () => {
      this.personaService.eliminar(persona.codper).subscribe({
        next: () => this.cargarPersonas(),
        error: (err) => this.mostrarError('No se pudo eliminar a la persona.', err)
      });
    });
  }

  protected habilitar(persona: Persona): void {
    this.confirmacion.abrir('¿Seguro de Habilitar a la Persona?', () => {
      this.personaService.habilitar(persona.codper).subscribe({
        next: () => this.cargarPersonas(),
        error: (err) => this.mostrarError('No se pudo habilitar a la persona.', err)
      });
    });
  }

  // V -> ver / imprimir
  protected ver(persona: Persona): void {
    this.personaDetalle.abrir(persona.codper);
  }

  protected datosAcceso(persona: Persona): void {
    this.accesoForm.abrir(persona);
  }

  // ---------- helpers ----------

  protected usarFotoPorDefecto(event: Event): void {
    (event.target as HTMLImageElement).src = FOTO_POR_DEFECTO;
  }

  private mostrarError(mensaje: string, err: { error?: { message?: string } }): void {
    console.error(mensaje, err);
    this.mensajeError.set(err.error?.message ?? mensaje);
  }
}
