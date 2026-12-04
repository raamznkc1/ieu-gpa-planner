import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('altta resmi site olmadığı notu görünür', () => {
    render(<App />);
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      "Bu site İzmir Ekonomi Üniversitesi'nin resmi sitesi değildir.",
    );
  });
});
