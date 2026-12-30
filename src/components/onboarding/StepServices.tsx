"use client";

import { Plus, Sparkles, Trash2 } from "lucide-react";
import {
  Controller,
  useFieldArray,
  useWatch,
  type UseFormReturn,
} from "react-hook-form";
import { toast } from "sonner";
import { AnimatedCheckIcon } from "@/components/icons/AnimatedIcons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { formatCurrency } from "@/lib/i18n/formatters";
import {
  BUFFER_OPTIONS,
  DURATION_OPTIONS,
  buildSuggestedServices,
  createClientId,
  translateValidationMessage,
} from "@/lib/onboarding/helpers";
import type { OnboardingFormValues } from "@/lib/validation/schemas";

export interface StepServicesProps {
  form: UseFormReturn<OnboardingFormValues>;
}

export function StepServices({ form }: StepServicesProps) {
  const { locale, t } = useLocale();
  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: "services",
  });

  const category = useWatch({ control: form.control, name: "category" });
  const currency = useWatch({ control: form.control, name: "currency" });
  const watchedServices = useWatch({ control: form.control, name: "services" });

  const errors = form.formState.errors;
  const currencySymbol = currency === "BRL" ? "R$" : "£";

  function handleLoadSuggested() {
    const suggested = buildSuggestedServices(category, currency, t);
    replace(suggested);
    toast.success(t.onboarding.services.suggestedLoadedToast, {
      icon: <AnimatedCheckIcon size={16} active />,
    });
  }

  function handleAddService() {
    append({
      id: createClientId("srv"),
      name: "",
      description: "",
      durationMinutes: 45,
      bufferMinutes: 10,
      priceAmount: currency === "BRL" ? 150 : 55,
      active: true,
    });
  }

  const rootErrorMessage =
    errors.services && "message" in errors.services
      ? translateValidationMessage(errors.services.message as string | undefined, t)
      : errors.services && "root" in errors.services
        ? translateValidationMessage(errors.services.root?.message, t)
        : undefined;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {t.onboarding.services.heading}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t.onboarding.services.subtitle}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleLoadSuggested}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.onboarding.services.loadSuggested}</span>
        </Button>
      </div>

      <div className="rounded-lg bg-muted/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        {t.onboarding.services.zeroPaymentNote}
      </div>

      {rootErrorMessage ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {rootErrorMessage}
        </p>
      ) : null}

      <div className="divide-y divide-border border-y border-border">
        {fields.map((fieldItem, index) => {
          const rowErrors = errors.services?.[index];
          const rowValues = watchedServices?.[index];
          const isActive = rowValues?.active ?? true;
          const numericPrice = Number(rowValues?.priceAmount ?? 0);
          const formattedPrice = Number.isFinite(numericPrice)
            ? formatCurrency(Math.max(0, numericPrice), currency, locale)
            : formatCurrency(0, currency, locale);
          const canRemove = fields.length > 1;

          return (
            <div key={fieldItem.id} className="space-y-4 py-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-medium tabular-nums text-muted-foreground">
                    {t.onboarding.services.serviceRowLabel}{" "}
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <Controller
                    control={form.control}
                    name={`services.${index}.active`}
                    render={({ field }) => (
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          aria-label={t.onboarding.services.activeLabel}
                        />
                        <span>
                          {field.value
                            ? t.onboarding.services.activeLabel
                            : t.onboarding.services.inactiveLabel}
                        </span>
                      </label>
                    )}
                  />
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!canRemove}
                  title={
                    canRemove
                      ? t.onboarding.services.removeService
                      : t.onboarding.services.removeServiceDisabledHint
                  }
                  onClick={() => remove(index)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.common.delete}</span>
                </Button>
              </div>

              <div
                className={
                  isActive
                    ? "grid gap-4 sm:grid-cols-2"
                    : "grid gap-4 opacity-60 sm:grid-cols-2"
                }
              >
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor={`srv-name-${index}`}>
                    {t.onboarding.services.nameLabel}
                  </Label>
                  <Input
                    id={`srv-name-${index}`}
                    placeholder={t.onboarding.services.namePlaceholder}
                    aria-invalid={Boolean(rowErrors?.name)}
                    {...form.register(`services.${index}.name`)}
                  />
                  {rowErrors?.name ? (
                    <p className="text-xs text-destructive">
                      {translateValidationMessage(rowErrors.name.message, t)}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={`srv-desc-${index}`}>
                      {t.onboarding.services.descriptionLabel}
                    </Label>
                    <span className="text-xs text-muted-foreground">
                      {t.common.optional}
                    </span>
                  </div>
                  <Input
                    id={`srv-desc-${index}`}
                    placeholder={t.onboarding.services.descriptionPlaceholder}
                    maxLength={240}
                    aria-invalid={Boolean(rowErrors?.description)}
                    {...form.register(`services.${index}.description`)}
                  />
                  {rowErrors?.description ? (
                    <p className="text-xs text-destructive">
                      {translateValidationMessage(rowErrors.description.message, t)}
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`srv-dur-${index}`}>
                      {t.onboarding.services.durationLabel}
                    </Label>
                    <Controller
                      control={form.control}
                      name={`services.${index}.durationMinutes`}
                      render={({ field }) => (
                        <Select
                          value={String(field.value)}
                          onValueChange={(value) =>
                            field.onChange(Number.parseInt(value, 10))
                          }
                        >
                          <SelectTrigger id={`srv-dur-${index}`} className="w-full tabular-nums">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {DURATION_OPTIONS.map((minutes) => (
                              <SelectItem
                                key={minutes}
                                value={String(minutes)}
                                className="tabular-nums"
                              >
                                {minutes} {t.common.minutesUnit}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`srv-buf-${index}`}>
                      {t.onboarding.services.bufferLabel}
                    </Label>
                    <Controller
                      control={form.control}
                      name={`services.${index}.bufferMinutes`}
                      render={({ field }) => (
                        <Select
                          value={String(field.value)}
                          onValueChange={(value) =>
                            field.onChange(Number.parseInt(value, 10))
                          }
                        >
                          <SelectTrigger id={`srv-buf-${index}`} className="w-full tabular-nums">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {BUFFER_OPTIONS.map((minutes) => (
                              <SelectItem
                                key={minutes}
                                value={String(minutes)}
                                className="tabular-nums"
                              >
                                {minutes === 0
                                  ? t.onboarding.services.noBuffer
                                  : `${minutes} ${t.common.minutesUnit}`}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="col-span-2 space-y-1.5 sm:col-span-1">
                    <Label htmlFor={`srv-price-${index}`}>
                      {t.onboarding.services.priceLabel}
                    </Label>
                    <div className="flex items-center rounded-md border border-input bg-background focus-within:border-[var(--brand-primary)] focus-within:ring-2 focus-within:ring-[var(--brand-ring)]/30">
                      <span className="select-none border-r border-border bg-muted/50 px-2.5 py-2 font-mono text-xs text-muted-foreground">
                        {currencySymbol}
                      </span>
                      <input
                        id={`srv-price-${index}`}
                        type="number"
                        min={0}
                        step="0.5"
                        inputMode="decimal"
                        aria-invalid={Boolean(rowErrors?.priceAmount)}
                        className="h-9 w-full bg-transparent px-3 font-mono text-sm tabular-nums text-foreground outline-none"
                        {...form.register(`services.${index}.priceAmount`, {
                          valueAsNumber: true,
                        })}
                      />
                    </div>
                    <p className="font-mono text-xs tabular-nums text-muted-foreground">
                      {t.onboarding.services.pricePreviewPrefix} {formattedPrice}
                    </p>
                    {rowErrors?.priceAmount ? (
                      <p className="text-xs text-destructive">
                        {translateValidationMessage(rowErrors.priceAmount.message, t)}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Button type="button" variant="outline" onClick={handleAddService}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>{t.onboarding.services.addService}</span>
      </Button>
    </div>
  );
}
