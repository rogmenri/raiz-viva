import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HealthBadge } from './ui';

describe('HealthBadge', () => {
  it.each([
    ['HEALTHY', 'Sano'],
    ['ATTENTION', 'Atención'],
    ['CHECK', 'Revisar'],
  ] as const)('%s se muestra como "%s"', (status, label) => {
    render(<HealthBadge status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
