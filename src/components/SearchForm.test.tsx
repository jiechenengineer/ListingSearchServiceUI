import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SearchForm from './SearchForm';
import { DEFAULT_FILTERS } from '../types/listing';

describe('SearchForm', () => {
  it('renders all filters with provided controlled values', () => {
    render(<SearchForm form={{ ...DEFAULT_FILTERS, city: 'Seattle', pageSize: '10' }} loading={false} onChange={vi.fn()} onSubmit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByLabelText('Minimum price')).toBeTruthy();
    expect(screen.getByLabelText('Maximum price')).toBeTruthy();
    expect(screen.getByLabelText('Minimum bedrooms')).toBeTruthy();
    expect((screen.getByLabelText('City') as HTMLInputElement).value).toBe('Seattle');
    expect((screen.getByLabelText('Results per page') as HTMLSelectElement).value).toBe('10');
  });

  it('forwards input changes, submit, and clear actions to the parent', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const onReset = vi.fn();
    const { container } = render(<SearchForm form={DEFAULT_FILTERS} loading={false} onChange={onChange} onSubmit={onSubmit} onReset={onReset} />);
    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Portland' } });
    fireEvent.submit(container.querySelector('form')!);
    fireEvent.click(screen.getByRole('button', { name: /Clear all filters/ }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('disables search submission while a request is loading', () => {
    render(<SearchForm form={DEFAULT_FILTERS} loading onChange={vi.fn()} onSubmit={vi.fn()} onReset={vi.fn()} />);
    expect((screen.getByRole('button', { name: /Search listings/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});
