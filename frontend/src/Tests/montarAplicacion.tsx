import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import Aplicacion from '../App';
import { usuariosIniciales } from '../data/Usuarios';
import { productosIniciales } from '../data/products';
import { notificacionesApi, productosApi, usuariosApi } from '../services/api';

export async function abrirComoAdministrador(seccion: string) {
  const administrador = usuariosIniciales[0];
  vi.spyOn(usuariosApi, 'iniciarSesion').mockResolvedValue(administrador);
  vi.spyOn(notificacionesApi, 'listarPorUsuario').mockResolvedValue([]);
  vi.spyOn(usuariosApi, 'listar').mockResolvedValue(usuariosIniciales);
  vi.spyOn(productosApi, 'listar').mockResolvedValue(productosIniciales);
  render(<MemoryRouter initialEntries={['/login']}><Aplicacion /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: administrador.correo } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: administrador.contrasena } });
  fireEvent.click(screen.getByRole('button', { name: /entrar al sistema/i }));
  await screen.findByRole('heading', { name: /encuentra el sonido/i });
  fireEvent.click(await screen.findByRole('link', { name: seccion }));
}
