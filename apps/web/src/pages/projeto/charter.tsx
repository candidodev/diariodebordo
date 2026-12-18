import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { canApproveCharter, canEditCharter, missingCharterFields } from '@diario/shared';
import type { CharterVersion, Project } from '@diario/shared';
import { cn } from 'cn';
import { Confirm } from '@/components/confirm';
import { Stamp } from '@/components/stamp';
import { LoadError, Loading } from '@/components/states';
import { ListDiff, TextDiff, ValueDiff } from '@/components/text-diff';
import { Button } from '@/components/ui/button';
import { announce } from '@/lib/announce';
import { CHARTER_FIELDS } from '@/lib/charter-fields';
import { formatDay, formatMoment } from '@/lib/format';
import {
  charterQuery,
  useApproveCharter,
  useDiscardCharter,
  useSubmitCharter,
} from '@/lib/queries';
import { useUser } from '@/lib/session';
import { useProject } from './project-layout';

export function Charter() {
  const project = useProject();
  const charter = useQuery(charterQuery(project.id));
  const [search] = useSearchParams();
  const [justApproved, setJustApproved] = useState<number | null>(null);

  if (charter.isPending) return <Loading label="Carregando o termo" />;
  if (charter.isError) return <LoadError error={charter.error} retry={charter.refetch} />;

  const versions = charter.data;
  const [latest] = versions;
  if (!latest) return <NoCharter project={project} />;

  const shown = versions.find((item) => item.version === Number(search.get('versao'))) ?? latest;
  // Uma revisão é lida contra a última versão que valia antes dela.
  const previous = versions.find((item) => item.version < shown.version);
  const pending = shown === latest && !shown.approvedAt && canEditCharter(project.status);
  const canApprove = canApproveCharter(project.viewer) && missingFields(shown).length === 0;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_14rem]">
      <PageTitle project={project} />
      <div className="grid min-w-0 content-start gap-8">
        <Heading version={shown} />
        {pending && <PendingNotice project={project} version={shown} />}
        <Document version={shown} previous={previous} />
        {pending && canApprove && (
          <Approval project={project} version={shown} onApproving={setJustApproved} />
        )}
        {shown.approvedAt && shown.approvedBy && (
          <Stamp
            label="Aprovado"
            by={shown.approvedBy.name}
            at={shown.approvedAt}
            fresh={justApproved === shown.version}
          />
        )}
        {shown === latest && shown.approvedAt && canEditCharter(project.status) && (
          <div className="grid justify-items-start gap-3 border-t pt-6">
            <p className="max-w-prose text-tinta-suave">
              Esta versão não muda mais. Se a pesquisa tomar outro rumo, comece uma revisão: ela
              vira a versão {shown.version + 1} e também passa pela aprovação.
            </p>
            <Button variant="outline" asChild>
              <Link to="editar">Propor revisão</Link>
            </Button>
          </div>
        )}
      </div>
      <VersionList versions={versions} shown={shown} />
    </div>
  );
}

function NoCharter({ project }: { project: Project }) {
  const editable = canEditCharter(project.status);
  return (
    <div className="grid justify-items-start gap-4">
      <PageTitle project={project} />
      <h2 className="text-2xl">
        {editable
          ? 'O termo de abertura ainda não foi escrito'
          : 'Este projeto foi arquivado sem termo de abertura'}
      </h2>
      <p className="max-w-prose text-lg">
        É o documento que diz o que a pesquisa quer responder e como. Qualquer pessoa da equipe pode
        escrever, e quem orienta aprova.
      </p>
      {editable && (
        <Button className="mt-2" asChild>
          <Link to="editar">Escrever o termo</Link>
        </Button>
      )}
    </div>
  );
}

const PageTitle = ({ project }: { project: Project }) => (
  <title>{`Termo de abertura, ${project.title} | Diário de Bordo`}</title>
);

function Heading({ version }: { version: CharterVersion }) {
  const { day, time } = formatMoment(version.updatedAt);
  return (
    <div className="flex items-start gap-5">
      {/* O número da folha muda de cor com o estado: azul enquanto se escreve, verde depois do carimbo. */}
      <span
        aria-hidden
        className={cn(
          'font-titulo text-6xl leading-none font-bold',
          version.approvedAt ? 'text-selo' : 'text-caneta',
        )}
      >
        {version.version}
      </span>
      <div className="grid gap-1">
        <h2 className="text-2xl">Termo de abertura, versão {version.version}</h2>
        <p className="text-tinta-suave">
          Última gravação por {version.updatedBy.name} em {day}, às {time}
        </p>
      </div>
    </div>
  );
}

const missingFields = (version: CharterVersion) =>
  missingCharterFields(version, version.version > 1);

interface PendingProps {
  project: Project;
  version: CharterVersion;
}

/** No topo: em que pé está o texto e o que dá para fazer com ele. */
function PendingNotice({ project, version }: PendingProps) {
  const { user } = useUser();
  const submit = useSubmitCharter(project.id);
  const discard = useDiscardCharter(project.id);

  const isRevision = version.version > 1;
  const approver = canApproveCharter(project.viewer);
  const incomplete = missingFields(version).length > 0;
  const busy = submit.isPending || discard.isPending;
  const onSubmit = () =>
    announce(submit.mutateAsync(version.revision), 'Termo enviado para aprovação');
  const onDiscard = () => announce(discard.mutateAsync(version.revision), 'Revisão descartada');

  return (
    <div className="grid gap-4 rounded-md bg-marca-clara p-5">
      <p className="max-w-prose text-lg">
        {pendingMessage({
          approver,
          incomplete,
          submitted: Boolean(version.submittedAt),
          hasAdvisor: project.team.advisors > 0,
        })}
      </p>
      <div className="flex flex-wrap gap-3">
        {!approver && !version.submittedAt && !incomplete && (
          <Button disabled={busy} onClick={onSubmit}>
            Enviar para aprovação
          </Button>
        )}
        <Button variant="outline" asChild>
          <Link to="editar">{incomplete ? 'Continuar escrevendo' : 'Editar texto'}</Link>
        </Button>
        {isRevision && (approver || version.createdBy.id === user.id) && (
          <Confirm
            trigger={
              <Button variant="ghost" disabled={busy}>
                Descartar revisão
              </Button>
            }
            title="Descartar esta revisão?"
            description={`O texto da versão ${version.version} será apagado. A versão aprovada continua valendo, e o histórico guarda que houve uma revisão.`}
            action="Descartar revisão"
            variant="destructive"
            onConfirm={onDiscard}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Documento se assina no fim, depois de lido. O botão fica no lugar exato em que o carimbo cai.
 */
function Approval({
  project,
  version,
  onApproving,
}: PendingProps & { onApproving: (version: number) => void }) {
  const approve = useApproveCharter(project.id);
  const onApprove = () => {
    // Antes da resposta, para o carimbo já nascer animado quando a versão aprovada aparecer.
    onApproving(version.version);
    return announce(approve.mutateAsync(version.revision), 'Termo aprovado');
  };
  return (
    <div className="grid justify-items-start gap-4 border-t pt-6">
      <p className="max-w-prose">
        Ao aprovar, seu nome, a data e a hora ficam carimbados aqui, e esta versão não muda mais.
      </p>
      <Button variant="seal" disabled={approve.isPending} onClick={() => void onApprove()}>
        Aprovar termo
      </Button>
    </div>
  );
}

function pendingMessage(state: {
  approver: boolean;
  incomplete: boolean;
  submitted: boolean;
  hasAdvisor: boolean;
}) {
  if (state.incomplete) {
    return 'O texto está pela metade. Para seguir, preencha o problema de pesquisa e o objetivo geral.';
  }
  if (state.approver) {
    return state.submitted
      ? 'A equipe terminou este texto e espera a sua aprovação, no fim do documento.'
      : 'A equipe ainda não enviou este texto. Se ele já estiver bom, você pode aprovar no fim do documento.';
  }
  if (!state.hasAdvisor) {
    return state.submitted
      ? 'Texto pronto. Quando alguém aceitar o convite de orientação, vai encontrar o termo esperando aprovação.'
      : 'O texto está gravado. Envie quando estiver pronto, mesmo que a orientação ainda não tenha aceitado o convite.';
  }
  return state.submitted
    ? 'Texto enviado. Quem orienta já recebeu um aviso e precisa aprovar.'
    : 'O texto está gravado, mas quem orienta ainda não foi avisado. Envie quando estiver pronto.';
}

function Document({
  version,
  previous,
}: {
  version: CharterVersion;
  previous: CharterVersion | undefined;
}) {
  const [comparing, setComparing] = useState(true);
  const base = comparing ? previous : undefined;
  const [problem, objective, ...others] = CHARTER_FIELDS;

  const text = ({ name, label }: (typeof CHARTER_FIELDS)[number]) => (
    <Section key={name} title={label} empty={!version[name] && !base?.[name]}>
      <p className="whitespace-pre-wrap">
        {base ? <TextDiff before={base[name]} after={version[name]} /> : version[name]}
      </p>
    </Section>
  );

  return (
    <div className="grid gap-7">
      {version.changeReason && (
        <Section title="Por que o termo mudou">
          <p className="whitespace-pre-wrap">{version.changeReason}</p>
        </Section>
      )}
      {previous && (
        <label className="flex w-fit cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="size-5"
            checked={comparing}
            onChange={(event) => setComparing(event.target.checked)}
          />
          Mostrar o que mudou desde a versão {previous.version}
        </label>
      )}
      {problem && text(problem)}
      {objective && text(objective)}
      <Section
        title="Objetivos específicos"
        empty={version.specificObjectives.length === 0 && !base?.specificObjectives.length}
      >
        <ul className="grid list-disc gap-1.5 pl-5 marker:text-traco">
          <ListDiff
            before={base?.specificObjectives ?? version.specificObjectives}
            after={version.specificObjectives}
          />
        </ul>
      </Section>
      {others.map(text)}
      <Section
        title="Período"
        empty={!version.startDate && !version.expectedEndDate && !base?.startDate}
      >
        <dl className="grid w-fit grid-cols-[auto_1fr] gap-x-5 gap-y-1">
          <dt className="text-tinta-suave">Início</dt>
          <dd>
            <DayDiff before={base} after={version} field="startDate" />
          </dd>
          <dt className="text-tinta-suave">Previsão de término</dt>
          <dd>
            <DayDiff before={base} after={version} field="expectedEndDate" />
          </dd>
        </dl>
      </Section>
    </div>
  );
}

function DayDiff({
  before,
  after,
  field,
}: {
  before: CharterVersion | undefined;
  after: CharterVersion;
  field: 'startDate' | 'expectedEndDate';
}) {
  const show = (value: string | null) => (value ? formatDay(value) : 'não definido');
  return <ValueDiff before={show((before ?? after)[field])} after={show(after[field])} />;
}

function Section({
  title,
  empty = false,
  children,
}: {
  title: string;
  empty?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-1.5">
      <h3 className="text-lg">{title}</h3>
      <div className="max-w-[68ch] text-[1.0625rem] leading-relaxed break-words">
        {empty ? <p className="text-tinta-suave">Não preenchido</p> : children}
      </div>
    </section>
  );
}

function VersionList({ versions, shown }: { versions: CharterVersion[]; shown: CharterVersion }) {
  if (versions.length < 2) return null;
  return (
    <nav aria-labelledby="versoes" className="grid content-start gap-3 lg:border-l-2 lg:pl-6">
      <h2 id="versoes" className="text-lg">
        Versões
      </h2>
      <ul className="grid gap-1">
        {versions.map((version) => (
          <li key={version.version}>
            <Link
              to={`?versao=${version.version}`}
              aria-current={version === shown ? 'page' : undefined}
              className="grid rounded-md px-3 py-2.5 hover:bg-caneta-clara aria-[current=page]:bg-papel"
            >
              <span className="font-semibold">Versão {version.version}</span>
              <span className="text-[0.9375rem] text-tinta-suave">
                {version.approvedAt
                  ? `Aprovada em ${formatMoment(version.approvedAt).day}`
                  : version.submittedAt
                    ? 'Espera aprovação'
                    : 'Em escrita'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
