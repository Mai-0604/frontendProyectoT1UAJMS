import { Component, inject, Output, EventEmitter } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth } from '../../../core/services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private authService = inject(Auth);
  private fb = inject(FormBuilder);

  @Output() autenticado = new EventEmitter<void>();
  @Output() cerrado = new EventEmitter<void>();

  loginForm = this.fb.nonNullable.group({
    login: ['', [Validators.required, Validators.maxLength(15)]],
    passwd: ['', Validators.required],
  });

  errorMessage = '';
  cargando = false;

  campoInvalido(campo: 'login' | 'passwd'): boolean {
    const control = this.loginForm.controls[campo];
    return control.invalid && (control.touched || control.dirty);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.cargando = true;

    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: (respuesta) => {
        console.log('Autenticación exitosa', respuesta);
        console.log('Token JWT:', respuesta.token);
        this.cargando = false;
        this.loginForm.reset();
        this.autenticado.emit();
      },
      error: (err) => {
        this.cargando = false;
        
        this.errorMessage = err.status === 0
          ? 'No se pudo conectar con el servidor'
          : 'Usuario o contraseña incorrectos';
     
        console.log(this.errorMessage, err);
      },
    });
  }

  cancelar(): void {
    this.errorMessage = '';
    this.loginForm.reset();
    this.cerrado.emit();
  }
}
