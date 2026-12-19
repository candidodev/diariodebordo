import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { Link } from 'react-router';
import { STATUS_TRANSITIONS, activationSteps, canChangeStatus, nextStep } from '@diario/shared';
import type { CharterVersion, Project, ProjectStatus, Step } from '@diario/shared';
import { cn } from 'cn';
import { Confirm } from '@/components/confirm';
import { SheetRow } from '@/components/sheet';
import { LoadError, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { announce } from '@/lib/announce';
import { describeEvent } from '@/lib/describe-event';
import { formatDay } from '@/lib/format';
import { groupByDay } from '@/lib/group-by-day';
import { charterQuery, eventsQuery, useChangeStatus } from '@/lib/queries';
import { useProject } from './project-layout';

export function Overview() {
  const project = useProject();
  return (
    <div className="pb-8 md:pb-12">
      <title>{`${project.title} | Diário de Bordo`}</title>
      {project.status === 'draft' ? (
        <Activation project={project} />
      ) : (
        <Running project={project} />
      )}
      <History projectId={project.id} />
    </div>
  );
}

/** Rascunho: o que falta, de quem é a vez e o botão para resolver. Os vistos ficam na margem. */
function Activation({ project }: { project: Project }) {
  const steps = activationSteps(project, project.viewer);
  const current = steps.find((step) => !step.done && step.canAct);
  return (
    <section aria-labelledby="falta" className="pt-5 md:pt-8">
      <SheetRow>
        <h2 id="falta" className="text-2xl">
          O que falta para o projeto começar
        </h2>
      </SheetRow>
      <ul>
        {steps.map((step) => (
          <li
            key={step.id}
            className={cn(
              'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 px-5 py-4 sm:px-8 md:grid-cols-[var(--largura-margem)_minmax(0,1fr)] md:gap-x-0 md:px-0',
              step === current && 'bg-marca mix-blend-multiply',
            )}
          >
            <div className="flex items-center justify-between md:pr-5 md:pl-8">
              <span className="font-titulo text-lg font-semibold max-md:hidden">
                {step === current && 'Sua vez'}
              </span>
              <StepMark done={step.done} />
            </div>
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 md:pr-10 md:pl-8">
              <div>
                {step === current && <p className="font-titulo font-semibold md:hidden">Sua vez</p>}
                <p className="text-lg font-semibold">
                  {step.title}
                  <span className="sr-only">{step.done ? ', feito' : ', pendente'}</span>
                </p>
                <p className={cn(step !== current && 'text-tinta-suave')}>{step.detail}</p>
              </div>
              {step.canAct && (
                <StepAction step={step} project={project} primary={step === current} />
              )}
            </div>
          </li>
        ))}
      </ul>
      {/* Ativar já é um dos passos acima. Aqui fica a saída para um rascunho abandonado. */}
      {canChangeStatus(project.viewer) && (
        <SheetRow className="pt-7" margin={<h2 className="text-lg">Situação</h2>}>
          <div className="grid gap-4">
            <p>O projeto ainda é um rascunho. Se a ideia não for adiante, você pode arquivar.</p>
            <StatusActions project={project} options={['archived']} />
          </div>
        </SheetRow>
      )}
    </section>
  );
}

function StepMark({ done }: { done: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-7 place-items-center rounded-full',
        done ? 'bg-selo text-folha' : 'border-2 border-traco',
      )}
    >
      {done && <Check className="size-4" strokeWidth={3} />}
    </span>
  );
}

const STEP_LABELS: Record<Exclude<Step['id'], 'activate' | 'charter'>, string> = {
  advisor: 'Convidar orientação',
  student: 'Convidar estudante',
};

function StepAction({
  step,
  project,
  primary,
}: {
  step: Step;
  project: Project;
  primary: boolean;
}) {
  if (step.id === 'activate') return <ActivateButton project={project} primary={primary} />;
  const label =
    step.id === 'charter'
      ? project.charterState === 'submitted'
        ? 'Ler o termo'
        : project.charterState === 'none'
          ? 'Escrever o termo'
          : 'Continuar o termo'
      : STEP_LABELS[step.id];
  const writing = step.id === 'charter' && project.charterState !== 'submitted';
  return (
    <Button asChild variant={primary ? 'default' : 'outline'}>
      <Link to={writing ? 'termo/editar' : step.target}>{label}</Link>
    </Button>
  );
}

function ActivateButton({ project, primary }: { project: Project; primary: boolean }) {
  const change = useStatusChange(project.id);
  const activate = () => change('active', 'Projeto ativado');
  if (project.charterState === 'approved') {
    return (
      <Button variant="seal" onClick={activate}>
        Ativar projeto
      </Button>
    );
  }
  // A RN01 só exige a equipe. Sem termo aprovado dá para ativar, mas não por distração.
  return (
    <Confirm
      trigger={<Button variant={primary ? 'seal' : 'outline'}>Ativar projeto</Button>}
      title="Ativar sem termo aprovado?"
      description="O termo de abertura ainda não foi aprovado. Você pode ativar agora e aprovar depois, mas a pesquisa vai começar sem o documento que define o que ela é."
      action="Ativar projeto"
      variant="seal"
      onConfirm={activate}
    />
  );
}

function useStatusChange(projectId: string) {
  const changeStatus = useChangeStatus(projectId);
  return (status: ProjectStatus, done: string) => announce(changeStatus.mutateAsync(status), done);
}

const SITUATION: Record<Exclude<ProjectStatus, 'draft'>, string> = {
  active: 'A pesquisa está em andamento.',
  paused: 'A pesquisa está parada por enquanto.',
  completed: 'A pesquisa terminou.',
  archived: 'O projeto está arquivado, só para consulta.',
};

interface Change {
  action: string;
  done: string;
  title: string;
  description: string;
}

/** O nome da ação é o mesmo no botão, no aviso e no histórico. */
function describeChange(from: ProjectStatus, to: ProjectStatus): Change {
  switch (to) {
    case 'paused':
      return {
        action: 'Pausar projeto',
        done: 'Projeto pausado',
        title: 'Pausar o projeto?',
        description: 'A equipe continua com acesso. Você pode retomar quando quiser.',
      };
    case 'completed':
      return {
        action: 'Concluir projeto',
        done: 'Projeto concluído',
        title: 'Concluir o projeto?',
        description: 'Use quando a pesquisa terminar. Se precisar, dá para reabrir.',
      };
    case 'archived':
      return {
        action: 'Arquivar projeto',
        done: 'Projeto arquivado',
        title: 'Arquivar o projeto?',
        description:
          'Ele sai da lista principal e o termo fica só para consulta. Se precisar, dá para reabrir.',
      };
    default:
      return from === 'paused'
        ? {
            action: 'Retomar projeto',
            done: 'Projeto retomado',
            title: 'Retomar o projeto?',
            description: 'Ele volta a ficar em andamento para toda a equipe.',
          }
        : {
            action: 'Reabrir projeto',
            done: 'Projeto reaberto',
            title: 'Reabrir o projeto?',
            description:
              'Ele volta a ficar em andamento. Para isso, precisa ter estudante e orientação na equipe.',
          };
  }
}

/** RF04: botões para mudar o estado, só para quem orienta. */
function StatusActions({ project, options }: { project: Project; options: ProjectStatus[] }) {
  const change = useStatusChange(project.id);
  return (
    <div className="flex flex-wrap gap-2.5">
      {options.map((status) => {
        const { action, done, title, description } = describeChange(project.status, status);
        return (
          <Confirm
            key={status}
            trigger={
              <Button variant="outline" size="sm" className="pointer-coarse:h-11">
                {action}
              </Button>
            }
            title={title}
            description={description}
            action={action}
            onConfirm={() => change(status, done)}
          />
        );
      })}
    </div>
  );
}

/** Em andamento: de quem é a vez, o que a pesquisa quer saber e em que pé ela está. */
function Running({ project }: { project: Project }) {
  const charter = useQuery(charterQuery(project.id));
  if (project.status === 'draft') return null;
  // Espera o termo para a pergunta não empurrar a página. Se ele falhar, o resto aparece sem ela.
  if (charter.isPending) {
    return (
      <SheetRow className="py-8 md:py-12">
        <Loading label="Abrindo o projeto" />
      </SheetRow>
    );
  }
  const step = nextStep(project, project.viewer);
  const approved = charter.data?.find((version) => version.approvedAt);

  return (
    <>
      {step && (
        <SheetRow
          turn={step.canAct}
          className={cn(!step.canAct && 'pt-7 md:pt-10')}
          margin={<h2 className="text-lg">{step.canAct ? 'Sua vez' : 'Próximo passo'}</h2>}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p className="text-lg font-semibold">{step.text}</p>
            <Button asChild variant={step.canAct ? 'default' : 'outline'}>
              <Link to="termo">Ver o termo</Link>
            </Button>
          </div>
        </SheetRow>
      )}
      {approved && <Question charter={approved} />}
      <SheetRow
        className={cn(!approved && 'pt-7 md:pt-10')}
        margin={<h2 className="text-lg">Situação</h2>}
      >
        <div className="grid gap-4">
          <p>{SITUATION[project.status]}</p>
          {canChangeStatus(project.viewer) && (
            <StatusActions project={project} options={[...STATUS_TRANSITIONS[project.status]]} />
          )}
        </div>
      </SheetRow>
    </>
  );
}

/** A pergunta que a pesquisa quer responder: é ela que dá sentido a tudo que vem depois. */
function Question({ charter }: { charter: CharterVersion }) {
  return (
    <SheetRow
      className="pt-7 pb-6 md:pt-11 md:pb-8"
      margin={<h2 className="text-lg">Problema de pesquisa</h2>}
    >
      <p className="letra-pergunta max-w-[30ch] font-titulo font-semibold text-pretty wrap-break-word">
        {charter.problemStatement}
      </p>
      {charter.startDate && charter.expectedEndDate && (
        <p className="mt-4 text-pretty text-tinta-suave">
          De {formatDay(charter.startDate)} a {formatDay(charter.expectedEndDate)}.
        </p>
      )}
    </SheetRow>
  );
}

/** Como no diário de papel: a data uma vez na margem, e os fatos do dia com a hora. */
function History({ projectId }: { projectId: string }) {
  const events = useInfiniteQuery(eventsQuery(projectId));
  return (
    <section aria-labelledby="historico" className="pt-6 md:pt-10">
      <SheetRow>
        <h2 id="historico" className="text-2xl">
          Histórico
        </h2>
        {events.isPending && <Loading label="Carregando o histórico" />}
        {events.isError && <LoadError error={events.error} retry={events.refetch} />}
      </SheetRow>
      {events.isSuccess &&
        groupByDay(events.data.pages.flatMap((page) => page.items)).map(({ day, items }) => (
          <SheetRow key={day} margin={<h3 className="text-lg">{day}</h3>}>
            <ol className="grid gap-2.5">
              {items.map((event) => (
                <li key={event.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)]">
                  <time dateTime={event.createdAt} className="text-tinta-suave tabular-nums">
                    {event.time}
                  </time>
                  <p>
                    <strong>{event.actor}</strong> {describeEvent(event)}
                  </p>
                </li>
              ))}
            </ol>
          </SheetRow>
        ))}
      {events.hasNextPage && (
        <SheetRow>
          <Button
            variant="outline"
            disabled={events.isFetchingNextPage}
            onClick={() => void events.fetchNextPage()}
          >
            Ver registros mais antigos
          </Button>
        </SheetRow>
      )}
    </section>
  );
}
