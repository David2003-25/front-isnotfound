import { useState, useEffect, type FormEvent } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks/useToast';
import { Button, Input, Alert } from '../../components/ui';
import logoImg from '../../assets/logo.png';

export const LoginView = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login, isSessionExpired, clearSessionExpired } = useAuth();
  const { success, warning } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (isSessionExpired) {
      warning('Tu sesión ha expirado o ya no es válida. Por favor, vuelve a ingresar.', 'Sesión Expirada');
      clearSessionExpired();
    }
  }, [isSessionExpired, warning, clearSessionExpired]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login({
        correo: email.trim(),
        passwordPlano: password,
      });
      success('Bienvenido de nuevo al sistema.', 'Inicio de sesión exitoso');
      navigate('/reportes', { replace: true });
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error al iniciar sesión. Verifica tus credenciales.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[400px] bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-8 sm:p-9">
      {/* Logo y título */}
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-[180px] h-[64px] flex items-center justify-center mb-5">
          <img
            src={logoImg}
            alt="Logo 404"
            className="max-w-full max-h-full object-contain"
          />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
          Iniciar sesión
        </h1>
        <p className="text-sm text-slate-500 mt-2">
          Ingrese sus credenciales para acceder al sistema.
        </p>
      </div>

      {/* Alerta de Error */}
      {error && (
        <div className="mb-5">
          <Alert
            type="error"
            title="No se pudo iniciar sesión"
            message={error}
            onClose={() => setError(null)}
          />
        </div>
      )}

      {/* Formulario */}
      <form className="space-y-5" onSubmit={handleSubmit}>
        <Input
          id="email"
          name="email"
          type="email"
          label="Correo electrónico"
          placeholder="admin@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
          leftIcon={<Mail className="w-[18px] h-[18px]" />}
        />

        <Input
          id="password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          label="Contraseña"
          placeholder="**********"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
          leftIcon={<Lock className="w-[18px] h-[18px]" />}
          rightIcon={
            <button
              type="button"
              id="togglePassword"
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              onClick={() => setShowPassword(!showPassword)}
              className="text-[#94A3B8] hover:text-[#64748B] p-1 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-[18px] h-[18px]" />
              ) : (
                <Eye className="w-[18px] h-[18px]" />
              )}
            </button>
          }
        />

        <Button
          type="submit"
          variant="primary"
          isLoading={isSubmitting}
          className="w-full mt-2"
        >
          Ingresar al sistema
        </Button>
      </form>
    </div>
  );
};
