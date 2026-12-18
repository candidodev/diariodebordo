import { useInfiniteQuery } from '@tanstack/react-query';
import { Check, Circle } from 'lucide-react';
import { Link } from 'react-router';
import { STATUS_TRANSITIONS, activationSteps, canChangeStatus, nextStep } from '@diario/shared';
import type { Project, ProjectStatus, Step } from '@diario/shared';
import { cn } from 'cn';
import { Confirm } from '@/components/confirm';
import { LoadError, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { announce } from '@/lib/announce';
import { describeEvent } from '@/lib/describe-event';
import { formatMoment } from '@/lib/format';
import { eventsQuery, useChangeStatus } from '@/lib/queries';
import { useProject } from './project-layout';

export function Overview() {
  const project = useProject();
  return (
    <div className="grid gap-12">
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

/** Rascunho: o que falta, de quem é a vez e o botão para resolver. */
function Activation({ project }: { project: Project }) {
  const steps = activationSteps(project, project.viewer);
  const current = steps.find((step) => !step.done && step.canAct);
  return (
    <section aria-labelledby="falta" className="grid gap-6">
      <h2 id="falta" className="text-2xl">
        O que falta para o projeto começar
      </h2>
      <ul className="grid gap-1">
        {steps.map((step) => (
          <li
            key={step.id}
            className="grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-3 border-b py-4 last:border-0 sm:grid-cols-[auto_1fr_auto] sm:items-center"
          >
            <StepMark done={step.done} />
            <div>
              <p className="text-lg font-semibold">
                {step.title}
                <span className="sr-only">{step.done ? ', feito' : ', pendente'}</span>
              </p>
              <p>
                <span className={cn(step === current ? 'marca-texto' : 'text-tinta-suave')}>
                  {step.detail}
                </span>
              </p>
            </div>
            {step.canAct && (
              <div className="col-start-2 sm:col-start-3">
                <StepAction step={step} project={project} primary={step === current} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {/* Ativar já é um dos passos acima. Aqui fica a saída para um rascunho abandonado. */}
      <StatusActions project={project} options={['archived']} />
    </section>
  );
}

function StepMark({ done }: { done: boolean }) {
  return done ? (
    <span aria-hidden className="grid size-8 place-items-center rounded-full bg-selo text-folha">
      <Check className="size-4.5" strokeWidth={3} />
    </span>
  ) : (
    <Circle aria-hidden className="size-8 text-traco" strokeWidth={1.5} />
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
  if (!canChangeStatus(project.viewer)) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {options.map((status) => {
        const { action, done, title, description } = describeChange(project.status, status);
        return (
          <Confirm
            key={status}
            trigger={<Button variant="outline">{action}</Button>}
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

function Running({ project }: { project: Project }) {
  if (project.status === 'draft') return null;
  const step = nextStep(project, project.viewer);

  return (
    <section aria-labelledby="situacao" className="grid gap-5">
      <h2 id="situacao" className="text-2xl">
        {SITUATION[project.status]}
      </h2>
      {step && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-marca-clara px-5 py-4">
          <p className="text-lg">{step.text}</p>
          <Button asChild variant={step.canAct ? 'default' : 'outline'}>
            <Link to="termo">Ver o termo</Link>
          </Button>
        </div>
      )}
      <StatusActions project={project} options={[...STATUS_TRANSITIONS[project.status]]} />
    </section>
  );
}

/** A margem do caderno: data e hora à esquerda, o fato à direita. */
function History({ projectId }: { projectId: string }) {
  const events = useInfiniteQuery(eventsQuery(projectId));
  return (
    <section aria-labelledby="historico" className="grid gap-4">
      <h2 id="historico" className="text-2xl">
        Histórico
      </h2>
      {events.isPending && <Loading label="Carregando o histórico" />}
      {events.isError && <LoadError error={events.error} retry={events.refetch} />}
      {events.isSuccess && (
        <ol className="grid">
          {events.data.pages
            .flatMap((page) => page.items)
            .map((event) => {
              const { day, time } = formatMoment(event.createdAt);
              return (
                <li key={event.id} className="grid sm:grid-cols-[8.5rem_1fr]">
                  <time
                    dateTime={event.createdAt}
                    className="flex gap-2 pt-2 text-[0.9375rem] leading-6 text-tinta-suave sm:flex-col sm:gap-0 sm:py-3 sm:pr-5 sm:text-right"
                  >
                    <span>{day}</span>
                    <span>{time}</span>
                  </time>
                  <p className="border-b py-2 sm:border-b-0 sm:border-l-2 sm:border-pauta sm:py-3 sm:pl-5">
                    <strong>{event.actor}</strong> {describeEvent(event)}
                  </p>
                </li>
              );
            })}
        </ol>
      )}
      {events.hasNextPage && (
        <Button
          variant="outline"
          className="justify-self-start"
          disabled={events.isFetchingNextPage}
          onClick={() => void events.fetchNextPage()}
        >
          Ver registros mais antigos
        </Button>
      )}
    </section>
  );
}
