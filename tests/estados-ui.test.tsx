import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MonthsTable } from '../src/components/MonthsTable';
import { EstadoCarregando, EstadoErro, EstadoVazio } from '../src/components/ui';

/**
 * Estados de interface (A95): carregando (loading), vazio (empty) e
 * erro (error) — componentes reais usados pelo App (enquanto as
 * configurações carregam do IndexedDB), pela tabela de meses sem
 * registros e pelas configurações com valor inválido.
 */
describe('estados de interface', () => {
  it('carregando: role=status com aria-busy, sem travar a leitura', () => {
    render(<EstadoCarregando />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(status).toHaveTextContent('Carregando');
  });

  it('vazio: tabela sem meses orienta a próxima ação', () => {
    render(
      <MonthsTable
        meses={[]}
        onMarcarPago={() => undefined}
        onDesfazerPago={() => undefined}
        onExcluir={() => undefined}
      />,
    );
    expect(screen.getByText(/Nenhum mês registrado ainda/)).toBeInTheDocument();
    expect(screen.getByText(/Registre o primeiro mês/)).toBeInTheDocument();
  });

  it('vazio: EstadoVazio renderiza a orientação recebida', () => {
    render(<EstadoVazio>Nenhum registro ainda.</EstadoVazio>);
    expect(screen.getByText('Nenhum registro ainda.')).toBeInTheDocument();
  });

  it('erro: role=alert com a mensagem de recuperação', () => {
    render(<EstadoErro>Faturamento inválido — use o formato 81000,00.</EstadoErro>);
    expect(screen.getByRole('alert')).toHaveTextContent(/Faturamento inválido/);
  });
});
