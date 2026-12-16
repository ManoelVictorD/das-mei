/**
 * Regressão design 16/12/2026: abertura sem estilo aplicado (texto
 * corrido colado à esquerda, cara de página quebrada). Causa: o plugin
 * @tailwindcss/vite estava instalado mas fora do vite.config — o
 * @import 'tailwindcss' não gerava utilidade nenhuma. E a data do
 * pagamento renderizava mm/dd/yyyy (locale do navegador).
 */
import { describe, expect, it } from 'vitest';

import vite from '../../../vite.config.ts?raw';
import form from '../../components/MonthForm.tsx?raw';

describe('design: estilo aplicado e data pt-BR', () => {
  it('plugin do Tailwind registrado no vite.config', () => {
    expect(vite).toContain("from '@tailwindcss/vite'");
    expect(vite).toContain('tailwindcss(),');
  });
  it('data do pagamento em dd/mm/aaaa, sem input nativo', () => {
    expect(form).not.toContain('type="date"');
    expect(form).toContain('placeholder="dd/mm/aaaa"');
  });
});
