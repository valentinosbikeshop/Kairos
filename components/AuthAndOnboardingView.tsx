'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useKairos } from '@/lib/kairosContext';
import {
  BiologicalSex,
  ExperienceLevel,
  PrimaryGoalType,
  UserProfile,
} from '@/types/kairos';
import { getAgeFromBirthDate } from '@/lib/formatters';
import { RoutineSetupConfigurator } from '@/components/RoutineBuilderAndRationale';
import { GabiHeaderCompanion } from '@/components/gabi/GabiMascotDecoration';
import { shouldActivateGabiTheme } from '@/components/gabi/gabiThemeHelper';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Lock, ShieldCheck, User } from 'lucide-react';

export function AuthAndOnboardingView() {
  const {
    user,
    profile,
    registerUser,
    loginUser,
    recoverUserPassword,
    saveUserProfile,
    saveUserRoutine,
    completeOnboarding,
  } = useKairos();

  // Auth Gate State
  const [authMode, setAuthMode] = useState<'register' | 'login' | 'recover'>('register');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [isGabi, setIsGabi] = useState(false);

  useEffect(() => {
    setIsGabi(shouldActivateGabiTheme(user));
  }, [user]);

  // Onboarding Step State (Step 1: Body Data -> Step 2: Routine Setup)
  const [onboardingStep, setOnboardingStep] = useState<1 | 2>(() => (profile ? 2 : 1));
  const [sex, setSex] = useState<BiologicalSex>(profile?.sex ?? 'male');
  const [birthDate, setBirthDate] = useState<string>(profile?.birthDate ?? '2000-01-01');
  const [heightCm, setHeightCm] = useState<string>(
    profile?.heightCm ? String(profile.heightCm) : '175'
  );
  const [weightKg, setWeightKg] = useState<string>(
    profile?.weightKg ? String(profile.weightKg) : '74'
  );
  const [bodyFat, setBodyFat] = useState<string>(
    profile?.bodyFatPercent !== undefined ? String(profile.bodyFatPercent) : ''
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    profile?.experienceLevel ?? 'beginner'
  );
  const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoalType>(
    profile?.primaryGoal ?? 'hypertrophy'
  );
  const [profileError, setProfileError] = useState<string | null>(null);

  const calculatedAge = useMemo(() => getAgeFromBirthDate(birthDate), [birthDate]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmittingAuth(true);

    if (authMode === 'register') {
      const res = await registerUser({
        username,
        displayName: displayName.trim() || username.trim(),
        password,
      });
      if (!res.ok) {
        setAuthError(res.error || 'No se pudo crear la cuenta.');
      } else {
        setOnboardingStep(1);
      }
    } else if (authMode === 'login') {
      const res = await loginUser({ username, password });
      if (!res.ok) {
        setAuthError(res.error || 'Credenciales incorrectas.');
      }
    } else {
      // Secure Password Change Mode (requires currentPassword verified server-side)
      if (!currentPassword) {
        setAuthError('Ingresa tu contraseña actual para validar tu identidad.');
        setSubmittingAuth(false);
        return;
      }
      if (password.length < 6) {
        setAuthError('La nueva contraseña debe tener al menos 6 caracteres.');
        setSubmittingAuth(false);
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Las contraseñas nuevas no coinciden.');
        setSubmittingAuth(false);
        return;
      }
      try {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username,
            currentPassword,
            newPassword: password,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          setAuthError(data.error || 'No se pudo actualizar la contraseña.');
        } else {
          const loginRes = await loginUser({ username, password });
          if (!loginRes.ok) {
            setAuthMode('login');
            setCurrentPassword('');
            setConfirmPassword('');
          }
        }
      } catch {
        setAuthError('Sin conexión con el servidor. Verifica tu red.');
      }
    }
    setSubmittingAuth(false);
  };

  const handleSaveProfileStep = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = parseFloat(heightCm);
    const w = parseFloat(weightKg);
    const bf = bodyFat.trim() ? parseFloat(bodyFat) : undefined;

    if (!birthDate || calculatedAge === null || calculatedAge < 10 || calculatedAge > 105) {
      setProfileError('Ingresa una fecha de nacimiento válida.');
      return;
    }

    if (!h || h < 110 || h > 240 || !w || w < 30 || w > 260) {
      setProfileError('Ingresa una altura (cm) y un peso (kg) válidos.');
      return;
    }

    setProfileError(null);
    const nextProfile: UserProfile = {
      sex,
      birthDate,
      age: calculatedAge,
      heightCm: Math.round(h * 10) / 10,
      weightKg: Math.round(w * 10) / 10,
      bodyFatPercent:
        bf !== undefined && bf >= 3 && bf <= 60 ? Math.round(bf * 10) / 10 : undefined,
      experienceLevel,
      primaryGoal,
      updatedAtIso: new Date().toISOString(),
    };

    await saveUserProfile(nextProfile);
    setOnboardingStep(2);
  };

  // Unused destructuring kept compatible with context type
  void recoverUserPassword;

  // ==================== SCREEN 1: ACCOUNT CREATION / LOGIN ====================
  if (!user) {
    return (
      <div className="min-h-[100dvh] flex flex-col justify-center px-5 pt-[max(1rem,calc(var(--k-safe-top)+0.5rem))] pb-[max(1rem,calc(var(--k-safe-bottom)+0.75rem))] overflow-y-auto gothic-sanctuary-bg">
        {/* Gothic Emblem Header */}
        <div className="text-center space-y-1.5 mb-4 sm:mb-6 k-view-enter">
          <div className="text-xs tracking-[0.35em] text-gothic">❖</div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="font-gothic text-[26px] sm:text-3xl font-semibold tracking-[0.22em] text-brand leading-tight">
              KAIROS
            </h1>
            <GabiHeaderCompanion active={isGabi} />
          </div>
          <p className="text-xs text-brand-muted max-w-[270px] mx-auto leading-snug">
            Disciplina física y registro preciso. Resguarda tu progreso sin riesgo de perderlo.
          </p>
          <div className="gothic-divider w-32 mx-auto mt-2" />
        </div>

        {/* Auth Switcher */}
        <div className="rounded-2xl border border-stoneborder bg-surface p-4 sm:p-5 space-y-3.5 kairos-card-alive k-view-enter">
          {authMode === 'recover' ? (
            <div className="flex items-center justify-between pb-1.5 border-b border-stoneborder">
              <div className="flex items-center gap-2 text-gothic">
                <KeyRound className="h-4 w-4" />
                <span className="font-gothic text-xs font-semibold uppercase tracking-wider text-brand">
                  Cambiar Contraseña
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
                className="min-h-[36px] text-xs text-brand-muted hover:text-brand px-2 rounded-lg transition-colors k-press"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-background p-1 border border-stoneborder">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError(null);
                }}
                className={`min-h-[44px] rounded-lg py-2 text-xs font-semibold transition-colors k-press ${
                  authMode === 'register'
                    ? 'bg-elevated text-brand border border-stoneborder shadow-sm'
                    : 'text-brand-muted hover:text-brand'
                }`}
              >
                Crear Cuenta
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
                className={`min-h-[44px] rounded-lg py-2 text-xs font-semibold transition-colors k-press ${
                  authMode === 'login'
                    ? 'bg-elevated text-brand border border-stoneborder shadow-sm'
                    : 'text-brand-muted hover:text-brand'
                }`}
              >
                Iniciar Sesión
              </button>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-3">
            {authMode === 'register' && (
              <div>
                <label className="block text-xs text-brand-muted mb-1">Tu nombre</label>
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ej: Isaías"
                  className="w-full min-h-[44px] rounded-xl border border-stoneborder bg-background px-3.5 py-2 text-[16px] text-brand placeholder-brand-subtle focus:border-gothic focus:outline-none transition-colors"
                />
              </div>
            )}

            <div>
              <label className="block text-xs text-brand-muted mb-1">Usuario o correo</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-subtle" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="usuario o email"
                  className="w-full min-h-[44px] rounded-xl border border-stoneborder bg-background py-2 pl-10 pr-3.5 text-[16px] text-brand placeholder-brand-subtle focus:border-gothic focus:outline-none transition-colors"
                />
              </div>
            </div>

            {authMode === 'recover' && (
              <div>
                <label className="block text-xs text-brand-muted mb-1">Contraseña actual</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-subtle" />
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Tu contraseña vigente"
                    className="w-full min-h-[44px] rounded-xl border border-stoneborder bg-background py-2 pl-10 pr-12 text-[16px] text-brand placeholder-brand-subtle focus:border-gothic focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    aria-label={showCurrentPassword ? 'Ocultar contraseña actual' : 'Mostrar contraseña actual'}
                    onClick={() => setShowCurrentPassword((v) => !v)}
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-lg text-brand-subtle hover:text-brand transition-colors k-press"
                  >
                    {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs text-brand-muted mb-1">
                {authMode === 'recover' ? 'Nueva contraseña' : 'Contraseña'}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-subtle" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  minLength={authMode === 'login' ? undefined : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={authMode === 'login' ? 'Tu contraseña' : 'Mínimo 6 caracteres'}
                  className="w-full min-h-[44px] rounded-xl border border-stoneborder bg-background py-2 pl-10 pr-12 text-[16px] text-brand placeholder-brand-subtle focus:border-gothic focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-lg text-brand-subtle hover:text-brand transition-colors k-press"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {authMode === 'login' && (
              <div className="flex justify-end -mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('recover');
                    setAuthError(null);
                  }}
                  className="min-h-[36px] inline-flex items-center text-[11px] text-gothic hover:underline cursor-pointer px-1 k-press"
                >
                  Cambiar contraseña
                </button>
              </div>
            )}

            {authMode === 'recover' && (
              <>
                <div>
                  <label className="block text-xs text-brand-muted mb-1">Confirmar nueva contraseña</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-subtle" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite la nueva contraseña"
                      className="w-full min-h-[44px] rounded-xl border border-stoneborder bg-background py-2 pl-10 pr-12 text-[16px] text-brand placeholder-brand-subtle focus:border-gothic focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      aria-label={showConfirmPassword ? 'Ocultar confirmación' : 'Mostrar confirmación'}
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-lg text-brand-subtle hover:text-brand transition-colors k-press"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-brand-muted leading-snug rounded-xl border border-stoneborder bg-background/60 px-3 py-2">
                  Por seguridad, cambiar tu contraseña requiere validar la contraseña actual. Si olvidaste tu clave, solicita un restablecimiento al administrador.
                </p>
              </>
            )}

            {authError && (
              <p
                role="alert"
                className="rounded-xl border border-status-regress/40 bg-status-regress/10 px-3 py-2 text-xs text-brand k-pop-in"
              >
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingAuth}
              className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-brand py-3 text-xs font-bold uppercase tracking-widest text-background transition-opacity disabled:opacity-60 k-press"
            >
              <span>
                {submittingAuth
                  ? 'Verificando...'
                  : authMode === 'register'
                    ? 'Crear Cuenta desde Cero'
                    : authMode === 'recover'
                      ? 'Actualizar Contraseña'
                      : 'Entrar a mi Cuenta'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>

            {authMode === 'recover' && (
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
                className="w-full min-h-[38px] flex items-center justify-center gap-1 text-[11px] text-brand-muted hover:text-brand transition-colors k-press"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Volver a Iniciar Sesión</span>
              </button>
            )}
          </form>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-brand-subtle text-center">
          <ShieldCheck className="h-3.5 w-3.5 text-gothic shrink-0" />
          <span>Datos respaldados en servidor: seguros aunque borres caché.</span>
        </div>
      </div>
    );
  }

  // ==================== SCREEN 2: POST-REGISTRATION ONBOARDING ====================
  return (
    <div className="min-h-[100dvh] px-4 sm:px-5 pt-[max(1rem,calc(var(--k-safe-top)+0.6rem))] pb-[max(1.25rem,calc(var(--k-safe-bottom)+1rem))] gothic-sanctuary-bg space-y-4">
      {/* Progress Indicator */}
      <div className="text-center space-y-1.5">
        <span className="font-gothic text-[11px] uppercase tracking-[0.22em] text-gothic">
          Paso {onboardingStep} de 2
        </span>
        <div className="flex items-center justify-center gap-2">
          <span
            className={`h-1 w-12 rounded-full transition-colors duration-200 ${
              onboardingStep >= 1 ? 'bg-gothic' : 'bg-stoneborder'
            }`}
          />
          <span
            className={`h-1 w-12 rounded-full transition-colors duration-200 ${
              onboardingStep >= 2 ? 'bg-gothic' : 'bg-stoneborder'
            }`}
          />
        </div>
      </div>

      {onboardingStep === 1 ? (
        <form onSubmit={handleSaveProfileStep} className="space-y-4 k-view-enter">
          <div className="text-center space-y-1">
            <h1 className="font-gothic text-xl font-semibold tracking-wide text-brand">
              Bienvenido, {user.displayName}
            </h1>
            <p className="text-xs text-brand-muted leading-relaxed">
              Tu cuenta inicia limpia desde cero. Añade tus medidas actuales para personalizar tus
              análisis y cargas.
            </p>
          </div>

          <div className="rounded-2xl border border-stoneborder bg-surface p-4 space-y-4">
            {/* Sex & Age */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-brand-muted mb-1.5">Perfil físico</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSex('male')}
                    className={`min-h-[42px] rounded-xl border py-2 text-xs font-medium transition-colors k-press ${
                      sex === 'male'
                        ? 'border-gothic bg-gothic/15 text-brand'
                        : 'border-stoneborder bg-background text-brand-muted'
                    }`}
                  >
                    Hombre
                  </button>
                  <button
                    type="button"
                    onClick={() => setSex('female')}
                    className={`min-h-[42px] rounded-xl border py-2 text-xs font-medium transition-colors k-press ${
                      sex === 'female'
                        ? 'border-gothic bg-gothic/15 text-brand'
                        : 'border-stoneborder bg-background text-brand-muted'
                    }`}
                  >
                    Mujer
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-brand-muted">Fecha nacimiento</label>
                  {calculatedAge !== null && (
                    <span className="text-[11px] font-mono text-gothic font-medium">
                      {calculatedAge} años
                    </span>
                  )}
                </div>
                <input
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full rounded-xl border border-stoneborder bg-background px-2.5 py-2 text-[15px] tabular-nums text-brand focus:border-gothic focus:outline-none"
                />
              </div>
            </div>

            {/* Height & Weight */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-brand-muted mb-1.5">Altura (cm)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  required
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="175"
                  className="w-full rounded-xl border border-stoneborder bg-background px-3 py-2 text-[16px] tabular-nums text-brand focus:border-gothic focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-brand-muted mb-1.5">Peso actual (kg)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="74"
                  className="w-full rounded-xl border border-stoneborder bg-background px-3 py-2 text-[16px] tabular-nums text-brand focus:border-gothic focus:outline-none"
                />
              </div>
            </div>

            {/* % Body Fat (Direct or Simple Visual Estimate Chips) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-brand-muted">% de Grasa Corporal (aprox.)</label>
                <span className="text-[11px] text-brand-subtle">Opcional</span>
              </div>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                value={bodyFat}
                onChange={(e) => setBodyFat(e.target.value)}
                placeholder={sex === 'male' ? 'Ej: 16' : 'Ej: 24'}
                className="w-full rounded-xl border border-stoneborder bg-background px-3 py-2 text-[16px] tabular-nums text-brand placeholder-brand-subtle focus:border-gothic focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(sex === 'male'
                  ? [
                      { label: 'Definido ~12%', val: '12' },
                      { label: 'Atlético ~16%', val: '16' },
                      { label: 'Promedio ~20%', val: '20' },
                      { label: '+25%', val: '25' },
                    ]
                  : [
                      { label: 'Definida ~19%', val: '19' },
                      { label: 'Atlética ~23%', val: '23' },
                      { label: 'Promedio ~27%', val: '27' },
                      { label: '+32%', val: '32' },
                    ]
                ).map((preset) => (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => setBodyFat(preset.val)}
                    className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-[11px] transition-colors k-press ${
                      bodyFat === preset.val
                        ? 'border-gothic bg-gothic/15 text-brand'
                        : 'border-stoneborder bg-background text-brand-muted'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Experience Level */}
            <div>
              <label className="block text-xs text-brand-muted mb-1.5">Nivel de experiencia</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'beginner', label: 'Principiante' },
                    { id: 'intermediate', label: 'Intermedio' },
                    { id: 'advanced', label: 'Avanzado' },
                  ] as { id: ExperienceLevel; label: string }[]
                ).map((lv) => (
                  <button
                    key={lv.id}
                    type="button"
                    onClick={() => setExperienceLevel(lv.id)}
                    className={`min-h-[42px] rounded-xl border py-2 text-xs font-medium transition-colors k-press ${
                      experienceLevel === lv.id
                        ? 'border-gothic bg-gothic/15 text-brand'
                        : 'border-stoneborder bg-background text-brand-muted'
                    }`}
                  >
                    {lv.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Goal */}
            <div>
              <label className="block text-xs text-brand-muted mb-1.5">Enfoque principal</label>
              <select
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value as PrimaryGoalType)}
                className="w-full rounded-xl border border-stoneborder bg-background px-3 py-2.5 text-[16px] text-brand focus:border-gothic focus:outline-none"
              >
                <option value="hypertrophy">Ganar masa muscular y estética</option>
                <option value="recomp">Recomposición (ganar músculo y bajar grasa)</option>
                <option value="strength">Aumentar fuerza máxima</option>
                <option value="hybrid">Rendimiento híbrido y resistencia</option>
              </select>
            </div>
          </div>

          {profileError && (
            <p className="text-xs text-status-regress text-center">{profileError}</p>
          )}

          <button
            type="submit"
            className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-brand py-3 text-xs font-bold uppercase tracking-widest text-background k-press"
          >
            <span>Guardar y Continuar</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      ) : (
        <div className="space-y-4 k-view-enter">
          <RoutineSetupConfigurator
            profile={profile}
            onSaveRoutine={async (createdRoutine) => {
              await saveUserRoutine(createdRoutine, true);
            }}
            onSkipOptional={() => {
              void completeOnboarding();
            }}
          />
        </div>
      )}
    </div>
  );
}
