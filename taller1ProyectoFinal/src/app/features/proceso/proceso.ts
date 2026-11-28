import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-proceso',
  standalone: true,
  imports: [],
  templateUrl: './proceso.html',
  styleUrl: './proceso.css',
})
export class Proceso {
  private route = inject(ActivatedRoute);

  protected titulo = signal('');
  protected detalle = signal('');

  ngOnInit(): void {
    this.titulo.set(this.route.snapshot.data['titulo'] ?? 'Página');
    this.detalle.set(this.route.snapshot.data['detalle'] ?? '');
  }
}
