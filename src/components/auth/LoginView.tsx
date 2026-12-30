"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { BrandSplash } from "@/components/brand/BrandSplash";
import { AnimatedCheckIcon } from "@/components/icons/AnimatedIcons";
import {
  AnimatedTabs,
  type AnimatedTabItem,
} from "@/components/motion/AnimatedTabs";
import { CenteredBrandHero } from "@/components/shared/CenteredBrandHero";
import { LocaleSwitcher } from "@/components/shared/LocaleSwitcher";
import { PoweredByFooter } from "@/components/shared/PoweredByFooter";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { AuthError, useAuth, type AuthErrorCode } from "@/lib/auth/AuthContext";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { translateValidationMessage } from "@/lib/onboarding/helpers";
import {
  authSignInSchema,
  authSignUpSchema,
  type AuthSignInValues,
  type AuthSignUpValues,
} from "@/lib/validation/schemas";

type AuthModeTab = "signin" | "signup";

function GoogleMarkIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function LoginView() {
  const router = useRouter();
  const { t } = useLocale();
  const {
    user,
    partner,
    loading,
    authMode,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signInDemoPartner,
  } = useAuth();

  const [tab, setTab] = useState<AuthModeTab>("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<
    "signin" | "signup" | "google" | "demo" | null
  >(null);

  const signInForm = useForm<AuthSignInValues>({
    resolver: zodResolver(authSignInSchema),
    defaultValues: { email: "", password: "" },
  });

  const signUpForm = useForm<AuthSignUpValues>({
    resolver: zodResolver(authSignUpSchema),
    defaultValues: {
      displayName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (loading || !user) {
      return;
    }
    if (partner?.onboardingCompleted) {
      router.replace("/dashboard");
    } else {
      router.replace("/onboarding");
    }
  }, [loading, user, partner, router]);

  function resolveAuthError(code: AuthErrorCode): string {
    switch (code) {
      case "invalidCredentials":
        return t.auth.invalidCredentialsError;
      case "emailAlreadyInUse":
        return t.auth.emailAlreadyInUseError;
      case "weakPassword":
        return t.auth.weakPasswordError;
      case "popupClosed":
        return t.auth.popupClosedError;
      case "googleUnavailable":
        return t.auth.googleUnavailableError;
      case "demoUnavailable":
        return t.auth.demoUnavailableError;
      case "networkError":
        return t.errors.networkError;
      default:
        return t.errors.generic;
    }
  }

  async function handleSignIn(values: AuthSignInValues): Promise<void> {
    setFormError(null);
    setBusyAction("signin");
    try {
      await signInWithEmail(values.email, values.password);
      toast.success(t.auth.signedInToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
    } catch (error) {
      const code = error instanceof AuthError ? error.code : "generic";
      setFormError(resolveAuthError(code));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSignUp(values: AuthSignUpValues): Promise<void> {
    setFormError(null);
    setBusyAction("signup");
    try {
      await signUpWithEmail(values.email, values.password, values.displayName);
      toast.success(t.auth.accountCreatedToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
    } catch (error) {
      const code = error instanceof AuthError ? error.code : "generic";
      setFormError(resolveAuthError(code));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleGoogle(): Promise<void> {
    setFormError(null);
    setBusyAction("google");
    try {
      await signInWithGoogle();
      toast.success(t.auth.signedInToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
    } catch (error) {
      const code = error instanceof AuthError ? error.code : "generic";
      setFormError(resolveAuthError(code));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDemoStudio(): Promise<void> {
    setFormError(null);
    setBusyAction("demo");
    try {
      await signInDemoPartner();
      toast.success(t.auth.demoSignedInToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
    } catch (error) {
      const code = error instanceof AuthError ? error.code : "generic";
      setFormError(resolveAuthError(code));
    } finally {
      setBusyAction(null);
    }
  }

  function handleTabChange(next: AuthModeTab): void {
    setTab(next);
    setFormError(null);
  }

  if (loading || user) {
    return <BrandSplash />;
  }

  const tabs: ReadonlyArray<AnimatedTabItem<AuthModeTab>> = [
    {
      value: "signin",
      label: t.auth.signInTab,
      icon: <LogIn className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      value: "signup",
      label: t.auth.createAccountTab,
      icon: <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ];

  const isLocalDemo = authMode === "local-demo";
  const isBusy = busyAction !== null;

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="w-full px-4 py-4 sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.auth.backToHome}</span>
          </Link>
          <div className="flex items-center gap-2">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-12 pt-4 sm:px-6">
        <CenteredBrandHero
          title={tab === "signin" ? t.auth.title : t.auth.signUpTitle}
          subtitle={tab === "signin" ? t.auth.subtitle : t.auth.signUpSubtitle}
          animated
          className="mb-8"
        />

        <section
          aria-label={tab === "signin" ? t.auth.signInTab : t.auth.createAccountTab}
          className="w-full max-w-md rounded-xl border border-border bg-card p-6 sm:p-7"
        >
          <AnimatedTabs
            items={tabs}
            value={tab}
            onValueChange={handleTabChange}
            layoutId="auth-mode-tabs"
            ariaLabel={t.nav.login}
            idPrefix="auth"
            fullWidth
            className="mb-6"
          />

          {formError ? (
            <div
              role="alert"
              className="mb-5 rounded-lg bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
            >
              {formError}
            </div>
          ) : null}

          {tab === "signin" ? (
            <form
              id="auth-panel-signin"
              role="tabpanel"
              aria-labelledby="auth-tab-signin"
              onSubmit={signInForm.handleSubmit(handleSignIn)}
              noValidate
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="signin-email">{t.auth.emailLabel}</Label>
                <Input
                  id="signin-email"
                  type="email"
                  autoComplete="email"
                  placeholder={t.auth.emailPlaceholder}
                  disabled={isBusy}
                  aria-invalid={Boolean(signInForm.formState.errors.email)}
                  {...signInForm.register("email")}
                />
                {signInForm.formState.errors.email ? (
                  <p className="text-xs text-destructive">
                    {translateValidationMessage(
                      signInForm.formState.errors.email.message,
                      t,
                    )}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signin-password">{t.auth.passwordLabel}</Label>
                <div className="relative">
                  <Input
                    id="signin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder={t.auth.passwordPlaceholder}
                    disabled={isBusy}
                    aria-invalid={Boolean(signInForm.formState.errors.password)}
                    className="pr-10"
                    {...signInForm.register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? t.auth.hidePasswordAria
                        : t.auth.showPasswordAria
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {signInForm.formState.errors.password ? (
                  <p className="text-xs text-destructive">
                    {translateValidationMessage(
                      signInForm.formState.errors.password.message,
                      t,
                    )}
                  </p>
                ) : null}
              </div>

              <Button type="submit" disabled={isBusy} className="w-full">
                {busyAction === "signin" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{t.auth.submittingSignIn}</span>
                  </>
                ) : (
                  <>
                    <span>{t.auth.signIn}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form
              id="auth-panel-signup"
              role="tabpanel"
              aria-labelledby="auth-tab-signup"
              onSubmit={signUpForm.handleSubmit(handleSignUp)}
              noValidate
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="signup-name">{t.auth.displayNameLabel}</Label>
                  <span className="text-xs text-muted-foreground">
                    {t.common.optional}
                  </span>
                </div>
                <Input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  placeholder={t.auth.displayNamePlaceholder}
                  disabled={isBusy}
                  aria-invalid={Boolean(signUpForm.formState.errors.displayName)}
                  {...signUpForm.register("displayName")}
                />
                {signUpForm.formState.errors.displayName ? (
                  <p className="text-xs text-destructive">
                    {translateValidationMessage(
                      signUpForm.formState.errors.displayName.message,
                      t,
                    )}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-email">{t.auth.emailLabel}</Label>
                <Input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder={t.auth.emailPlaceholder}
                  disabled={isBusy}
                  aria-invalid={Boolean(signUpForm.formState.errors.email)}
                  {...signUpForm.register("email")}
                />
                {signUpForm.formState.errors.email ? (
                  <p className="text-xs text-destructive">
                    {translateValidationMessage(
                      signUpForm.formState.errors.email.message,
                      t,
                    )}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-password">{t.auth.passwordLabel}</Label>
                <div className="relative">
                  <Input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder={t.auth.passwordPlaceholder}
                    disabled={isBusy}
                    aria-invalid={Boolean(signUpForm.formState.errors.password)}
                    className="pr-10"
                    {...signUpForm.register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? t.auth.hidePasswordAria
                        : t.auth.showPasswordAria
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {signUpForm.formState.errors.password ? (
                  <p className="text-xs text-destructive">
                    {translateValidationMessage(
                      signUpForm.formState.errors.password.message,
                      t,
                    )}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-confirm">{t.auth.confirmPasswordLabel}</Label>
                <Input
                  id="signup-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder={t.auth.confirmPasswordPlaceholder}
                  disabled={isBusy}
                  aria-invalid={Boolean(
                    signUpForm.formState.errors.confirmPassword,
                  )}
                  {...signUpForm.register("confirmPassword")}
                />
                {signUpForm.formState.errors.confirmPassword ? (
                  <p className="text-xs text-destructive">
                    {translateValidationMessage(
                      signUpForm.formState.errors.confirmPassword.message,
                      t,
                    )}
                  </p>
                ) : null}
              </div>

              <Button type="submit" disabled={isBusy} className="w-full">
                {busyAction === "signup" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{t.auth.submittingSignUp}</span>
                  </>
                ) : (
                  <>
                    <span>{t.auth.createAccount}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </form>
          )}

          <div className="my-5 flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground">
              {t.auth.orDivider}
            </span>
            <Separator className="flex-1" />
          </div>

          <div className="space-y-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={isBusy || isLocalDemo}
              onClick={handleGoogle}
              className="w-full"
            >
              {busyAction === "google" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <GoogleMarkIcon />
              )}
              <span>{t.auth.continueWithGoogle}</span>
            </Button>

            {isLocalDemo ? (
              <p className="text-center text-xs leading-relaxed text-muted-foreground">
                {t.auth.googleDisabledDemoHint}
              </p>
            ) : null}
          </div>

          {isLocalDemo ? (
            <div className="mt-5 border-t border-border pt-5">
              <Button
                type="button"
                variant="secondary"
                disabled={isBusy}
                onClick={handleDemoStudio}
                className="h-auto w-full flex-col items-start gap-1 py-3 text-left whitespace-normal"
              >
                <span className="flex w-full items-center justify-between gap-2 text-sm font-medium text-foreground">
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.auth.exploreDemoStudio}</span>
                  </span>
                  {busyAction === "demo" ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                </span>
                <span className="pl-6 text-xs font-normal text-muted-foreground">
                  {t.auth.exploreDemoSubtitle}
                </span>
              </Button>
              <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
                {t.auth.demoBanner}
              </p>
            </div>
          ) : null}
        </section>
      </main>

      <PoweredByFooter />
    </div>
  );
}
