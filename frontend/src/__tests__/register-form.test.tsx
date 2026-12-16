import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RegisterForm } from '@/components/forms/register-form';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

describe('RegisterForm validation', () => {
  it('shows validation errors on empty submit', async () => {
    render(<RegisterForm />);
    await userEvent.click(screen.getByRole('button', { name: /create workspace/i }));

    await waitFor(() => {
      expect(screen.getByText(/company name must be at least/i)).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByText(/slug must be at least/i)).toBeInTheDocument();
    });
  });

  it('shows error when passwords do not match', async () => {
    render(<RegisterForm />);

    await userEvent.type(screen.getByLabelText(/company name/i), 'Acme');
    await userEvent.type(screen.getByLabelText(/company slug/i), 'acme');
    await userEvent.type(screen.getByLabelText(/your name/i), 'Jane');
    await userEvent.type(screen.getByLabelText(/work email/i), 'jane@acme.com');

    // Find password inputs by placeholder
    const passwordInput = screen.getByPlaceholderText(/min 8 characters/i);
    const confirmInput = screen.getByLabelText(/confirm password/i);

    await userEvent.type(passwordInput, 'password123');
    await userEvent.type(confirmInput, 'different123');

    await userEvent.click(screen.getByRole('button', { name: /create workspace/i }));

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  it('shows error for invalid slug characters', async () => {
    render(<RegisterForm />);
    await userEvent.type(screen.getByLabelText(/company slug/i), 'Invalid Slug!');
    await userEvent.click(screen.getByRole('button', { name: /create workspace/i }));

    await waitFor(() => {
      expect(screen.getByText(/only contain lowercase/i)).toBeInTheDocument();
    });
  });
});
