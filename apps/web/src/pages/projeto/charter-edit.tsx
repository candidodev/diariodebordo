import { useQuery } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import type { FieldErrors, Resolver } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { canEditCharter, saveCharterSchema } from '@diario/shared';
import type { CharterVersion, Project, SaveCharterInput } from '@diario/shared';
import { Field, FieldError, FieldHint, FormError } from '@/components/field';
import { LeaveGuard } from '@/components/leave-guard';
import { SheetNumber, SheetRow } from '@/components/sheet';
import { LoadError, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CHARTER_FIELDS } from '@/lib/charter-fields';
import type { CharterTextField } from '@/lib/charter-fields';
import { showApiError } from '@/lib/forms';
import { charterQuery, useSaveCharter } from '@/lib/queries';
import { useProject } from './project-layout';

export function CharterEdit() {
  const project = useProject();
  // Sempre parte do texto atual do servidor: começar de uma cópia antiga terminaria em conflito.
  const charter = useQuery({ ...charterQuery(project.id), refetchOnMount: 'always' });

  if (!canEditCharter(project.status)) return <Navigate to="../termo" replace />;
  if (charter.isError || !charter.data || !charter.isFetchedAfterMount) {
    return (
      <SheetRow className="py-8">
        {charter.isError ? (
          <LoadError error={charter.error} retry={charter.refetch} />
        ) : (
          <Loading label="Abrindo o termo" />
        )}
      </SheetRow>
    );
  }
  return <CharterForm project={project} latest={charter.data[0]} />;
}

type FormValues = Record<CharterTextField, string> & {
  changeReason: string;
  /** Objetos, e não textos soltos, porque a lista do formulário precisa de uma identidade por linha. */
  specificObjectives: { text: string }[];
  startDate: string;
  expectedEndDate: string;
};

function toValues(version: CharterVersion | undefined, isNewRevision: boolean): FormValues {
  return {
    problemStatement: version?.problemStatement ?? '',
    generalObjective: version?.generalObjective ?? '',
    specificObjectives: (version?.specificObjectives ?? ['']).map((text) => ({ text })),
    justification: version?.justification ?? '',
    hypotheses: version?.hypotheses ?? '',
    initialMethodology: version?.initialMethodology ?? '',
    startDate: version?.startDate ?? '',
    expectedEndDate: version?.expectedEndDate ?? '',
    // A justificativa é de cada revisão: a da versão anterior não serve para a nova.
    changeReason: isNewRevision ? '' : (version?.changeReason ?? ''),
  };
}

function createResolver(
  expectedRevision: number | null,
  isRevision: boolean,
): Resolver<FormValues, unknown, SaveCharterInput> {
  return (values) => {
    const result = saveCharterSchema.safeParse({
      ...values,
      specificObjectives: values.specificObjectives
        .map(({ text }) => text)
        .filter((text) => text.trim() !== ''),
      startDate: values.startDate || null,
      expectedEndDate: values.expectedEndDate || null,
      changeReason: values.changeReason || null,
      expectedRevision,
    });
    const errors: FieldErrors<FormValues> = {};
    for (const issue of result.error?.issues ?? []) {
      const field = issue.path[0] as keyof FormValues;
      errors[field] ??= { type: 'validation', message: issue.message };
    }
    if (isRevision && !values.changeReason.trim()) {
      errors.changeReason = {
        type: 'required',
        message: 'Explique por que o termo precisa mudar.',
      };
    }
    return result.success && Object.keys(errors).length === 0
      ? { values: result.data, errors: {} }
      : { values: {}, errors };
  };
}

function CharterForm({
  project,
  latest,
}: {
  project: Project;
  latest: CharterVersion | undefined;
}) {
  const navigate = useNavigate();
  const save = useSaveCharter(project.id);
  // Guardado na abertura: se outra pessoa gravar enquanto isso, a API percebe e recusa.
  const [opened] = useState(() => {
    const pending = latest && !latest.approvedAt ? latest : undefined;
    const version = pending?.version ?? (latest?.version ?? 0) + 1;
    return {
      version,
      isRevision: version > 1,
      expectedRevision: pending?.revision ?? null,
      values: toValues(latest, !pending && version > 1),
    };
  });
  const form = useForm<FormValues, unknown, SaveCharterInput>({
    resolver: createResolver(opened.expectedRevision, opened.isRevision),
    defaultValues: opened.values,
  });
  const { errors, isSubmitting, isDirty } = form.formState;
  const objectives = useFieldArray({ control: form.control, name: 'specificObjectives' });

  const saved = useRef(false);
  const hasUnsaved = useCallback(() => isDirty && !saved.current, [isDirty]);

  const onSave = async (input: SaveCharterInput) => {
    try {
      await save.mutateAsync(input);
    } catch (error) {
      showApiError(form, error);
      return;
    }
    saved.current = true;
    toast.success('Termo gravado');
    await navigate('../termo');
  };

  const [problem, objective, ...others] = CHARTER_FIELDS;
  const textField = ({ name, label, hint, optional }: (typeof CHARTER_FIELDS)[number]) => (
    <Field
      key={name}
      inSheet
      label={label}
      hint={hint}
      optional={optional}
      error={errors[name]?.message}
    >
      {(control) => <Textarea {...control} {...form.register(name)} />}
    </Field>
  );

  return (
    <form noValidate onSubmit={(event) => form.handleSubmit(onSave)(event)}>
      <title>{`Escrever o termo, ${project.title} | Diário de Bordo`}</title>
      <LeaveGuard active={hasUnsaved} />
      <SheetRow
        className="pt-7 pb-5 md:items-start md:pt-10 md:pb-8"
        margin={<SheetNumber className="text-caneta max-md:hidden">{opened.version}</SheetNumber>}
      >
        <div className="grid gap-1.5">
          <h2 className="text-2xl sm:text-3xl">
            {opened.isRevision
              ? `Revisão do termo, versão ${opened.version}`
              : 'Termo de abertura da pesquisa'}
          </h2>
          <p className="max-w-prose text-tinta-suave">
            {opened.isRevision
              ? 'A versão aprovada continua valendo até a orientação aprovar esta.'
              : 'Não precisa terminar de uma vez: grave o que já tem e volte depois.'}
          </p>
        </div>
      </SheetRow>
      {opened.isRevision && (
        <Field
          inSheet
          label="Justificativa da alteração"
          hint="O que aconteceu na pesquisa para o termo precisar mudar?"
          error={errors.changeReason?.message}
        >
          {(control) => <Textarea {...control} {...form.register('changeReason')} />}
        </Field>
      )}
      {problem && textField(problem)}
      {objective && textField(objective)}
      <SheetRow
        className="md:items-start"
        margin={
          <div className="md:pt-2.5">
            <p id="objetivos" className="leading-snug font-semibold">
              Objetivos específicos <span className="font-normal text-tinta-suave">(opcional)</span>
            </p>
            <FieldHint id="objetivos-ajuda">
              Os passos menores que levam ao objetivo geral, um por linha.
            </FieldHint>
          </div>
        }
      >
        <div
          role="group"
          aria-labelledby="objetivos"
          aria-describedby="objetivos-ajuda"
          className="grid gap-2.5"
        >
          {objectives.fields.map((field, index) => (
            <div key={field.id} className="flex gap-2">
              <Input
                aria-label={`Objetivo específico ${index + 1}`}
                {...form.register(`specificObjectives.${index}.text`)}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Remover o objetivo específico ${index + 1}`}
                onClick={() => objectives.remove(index)}
              >
                <X aria-hidden />
              </Button>
            </div>
          ))}
          {errors.specificObjectives?.message && (
            <FieldError>{errors.specificObjectives.message}</FieldError>
          )}
          <Button
            type="button"
            variant="ghost"
            className="justify-self-start pl-3"
            onClick={() => objectives.append({ text: '' })}
          >
            <Plus aria-hidden />
            Adicionar objetivo
          </Button>
        </div>
      </SheetRow>
      {others.map(textField)}
      <SheetRow
        className="pb-8 md:items-start"
        margin={<p className="leading-snug font-semibold">Período</p>}
      >
        <div className="grid gap-5 sm:grid-cols-2 sm:items-start">
          <Field label="Início" optional error={errors.startDate?.message}>
            {(control) => <Input {...control} {...form.register('startDate')} type="date" />}
          </Field>
          <Field label="Previsão de término" optional error={errors.expectedEndDate?.message}>
            {(control) => <Input {...control} {...form.register('expectedEndDate')} type="date" />}
          </Field>
        </div>
      </SheetRow>
      {/* Sempre à vista: em texto longo, gravar não pode depender de rolar até o fim. */}
      <SheetRow
        data-barra-fixa
        className="linha-margem sticky bottom-0 z-10 border-t py-3.5 md:items-center"
        margin={
          isDirty && (
            <p role="status" className="text-[0.9375rem] font-semibold max-md:hidden">
              Há texto sem gravar
            </p>
          )
        }
      >
        <div className="grid gap-3">
          <FormError>
            {errors.root && (
              <>
                {errors.root.message} O que você escreveu continua aqui.
                {errors.root.type === 'charter_changed' && (
                  <>
                    {' '}
                    Copie antes de sair.{' '}
                    <Link to="../termo" target="_blank" className="underline">
                      Ver o texto atual em outra aba
                    </Link>
                  </>
                )}
              </>
            )}
          </FormError>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={isSubmitting}>
              Gravar termo
            </Button>
            <Button variant="ghost" asChild>
              <Link to="../termo">Cancelar</Link>
            </Button>
          </div>
        </div>
      </SheetRow>
    </form>
  );
}
