import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import Boton from '../../components/atoms/Button';

test('[Fallo intencional] se esperan dos eventos al pulsar una sola vez', () => {
  const alPulsar = vi.fn();
  render(<Boton onClick={alPulsar}>Guardar</Boton>);
  fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  expect(alPulsar).toHaveBeenCalledTimes(2);
});
