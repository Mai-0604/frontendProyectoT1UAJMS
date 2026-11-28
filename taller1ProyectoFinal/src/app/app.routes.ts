import { Routes } from '@angular/router';
import { MainLayout } from './layout/main-layout/main-layout';
import { Proceso } from './features/proceso/proceso';
import { GestionUsuarios } from './features/usuarios/gestion-usuarios/gestion-usuarios';
import { GestionAreas } from './features/areas/gestion-areas/gestion-areas';
import { GestionEditoriales } from './features/editoriales/gestion-editoriales/gestion-editoriales';
import { GestionTipos } from './features/tipos/gestion-tipos/gestion-tipos';
import { GestionAutores } from './features/autores/gestion-autores/gestion-autores';
import { GestionTextos } from './features/textos/gestion-textos/gestion-textos';
import { GestionEjemplares } from './features/ejemplares/gestion-ejemplares/gestion-ejemplares';
import { GestionPrestamos } from './features/prestamos/gestion-prestamos/gestion-prestamos';
import { GestionDevoluciones } from './features/prestamos/gestion-devoluciones/gestion-devoluciones';
import { AnularDevoluciones } from './features/prestamos/anular-devoluciones/anular-devoluciones';
import { MisPrestamos } from './features/prestamos/mis-prestamos/mis-prestamos';
import { GestionRoles } from './features/roles/gestion-roles/gestion-roles';
import { GestionMenus } from './features/menus/gestion-menus/gestion-menus';
import { AsignarProcesos } from './features/asignaciones/asignar-procesos/asignar-procesos';
import { AsignarMenus } from './features/asignaciones/asignar-menus/asignar-menus';
import { AsignarRoles } from './features/asignaciones/asignar-roles/asignar-roles';
import { BuscarEjemplares } from './features/busqueda/buscar-ejemplares/buscar-ejemplares';
import { VisualizarEjemplar } from './features/busqueda/visualizar-ejemplar/visualizar-ejemplar';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
    {
        path: '',
        component: MainLayout,
        children: [
            { path: '', redirectTo: 'inicio', pathMatch: 'full' },
            { path: 'inicio', component: BuscarEjemplares },
            { path: 'admin/usuarios', component: GestionUsuarios, canActivate: [authGuard] },
            { path: 'admin/roles', component: GestionRoles, canActivate: [authGuard] },
            { path: 'admin/menus', component: GestionMenus, canActivate: [authGuard] },
            { path: 'admin/menus-procesos', component: AsignarProcesos, canActivate: [authGuard] },
            { path: 'admin/roles-menus', component: AsignarMenus, canActivate: [authGuard] },
            { path: 'admin/usuarios-roles', component: AsignarRoles, canActivate: [authGuard] },
            { path: 'catalogo/buscar', component: BuscarEjemplares },
            { path: 'catalogo/ver/:codt', component: VisualizarEjemplar },
            { path: 'catalogo/areas', component: GestionAreas, canActivate: [authGuard] },
            { path: 'catalogo/editoriales', component: GestionEditoriales, canActivate: [authGuard] },
            { path: 'catalogo/tipos', component: GestionTipos, canActivate: [authGuard] },
            { path: 'catalogo/autores', component: GestionAutores, canActivate: [authGuard] },
            { path: 'catalogo/textos', component: GestionTextos, canActivate: [authGuard] },
            { path: 'catalogo/ejemplares', component: GestionEjemplares, canActivate: [authGuard] },
            { path: 'prestamos/nuevo', component: GestionPrestamos, canActivate: [authGuard] },
            { path: 'prestamos/devolver', component: GestionDevoluciones, canActivate: [authGuard] },
            { path: 'prestamos/anular', component: AnularDevoluciones, canActivate: [authGuard] },
            // Mis Préstamos: el usuario conectado ve sus préstamos (igual que en la app móvil)
            { path: 'prestamos/mis-prestamos', component: MisPrestamos, canActivate: [authGuard] },
            // Páginas informativas para el invitado (contenido de ejemplo)
            { path: 'info/horarios', component: Proceso, data: { titulo: 'Horarios de atención', detalle: 'Lunes a viernes de 08:00 a 20:00 y sábados de 09:00 a 13:00. Domingos y feriados cerrado.' } },
            { path: 'info/reglamento', component: Proceso, data: { titulo: 'Reglamento de préstamos', detalle: 'Préstamo a domicilio por 3 días y en sala durante el horario de atención. Se requiere presentar la cédula de identidad. Máximo 2 ejemplares por persona.' } },
            { path: 'info/servicios', component: Proceso, data: { titulo: 'Servicios', detalle: 'Préstamo de libros y revistas, sala de lectura, consulta de textos digitales y orientación en la búsqueda de material bibliográfico.' } },
            { path: 'info/contacto', component: Proceso, data: { titulo: 'Contacto', detalle: 'Teléfono: (4) 664-0000 · Correo: biblioteca@ejemplo.com · Calle Hermanos Ruiloba esq. Isidoro Pantoja.' } }
        ]
    }
];
