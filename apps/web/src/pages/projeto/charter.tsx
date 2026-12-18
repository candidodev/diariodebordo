import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { canApproveCharter, canEditCharter, missingCharterFields } from '@diario/shared';
import type { CharterVersion, Project } from '@diario/shared';
import { cn } from 'cn';
import { Confirm } from '@/components/confirm';
import { SheetNumber, SheetRow } from '@/components/sheet';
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

  if (charter.isPending || charter.isError) {
    return (
      <SheetRow className="py-8">
        {charter.isError ? (
          <LoadError error={charter.error} retry={charter.refetch} />
        ) : (
          <Loading label="Carregando o termo" />
        )}
      </SheetRow>
    );
  }

  const versions = charter.data;
  const [latest] = versions;
  if (!latest) return <NoCharter project={project} />;

  const shown = versions.find((item) => item.version === Number(search.get('versao'))) ?? latest;
  // Uma revisão é lida contra a última versão que valia antes dela.
  const previous = versions.find((item) => item.version < shown.version);
  const pending = shown === latest && !shown.approvedAt && canEditCharter(project.status);
  const canApprove = canApproveCharter(project.viewer) && missingFields(shown).length === 0;

  return (
    <div className="pb-8 md:pb-12">
      <PageTitle project={project} />
      {pending && <PendingNotice project={project} version={shown} />}
      <Document versions={versions} version={shown} previous={previous} />
      {pending && canApprove && (
        <Approval project={project} version={shown} onApproving={setJustApproved} />
      )}
      {shown.approvedAt && shown.approvedBy && (
        <SheetRow className="pt-9 md:items-center" margin={<h3 className="text-lg">Aprovação</h3>}>
          <Stamp
            label="Termo aprovado"
            by={shown.approvedBy.name}
            at={shown.approvedAt}
            fresh={justApproved === shown.version}
          />
        </SheetRow>
      )}
      {shown === latest && shown.approvedAt && canEditCharter(project.status) && (
        <SheetRow className="pt-9" margin={<h3 className="text-lg">Revisão</h3>}>
          <div className="grid justify-items-start gap-4">
            <p className="max-w-prose text-pretty">
              Esta versão não muda mais. Se a pesquisa tomar outro rumo, comece uma revisão: ela
              vira a versão {shown.version + 1} e também passa pela aprovação.
            </p>
            <Button variant="outline" asChild>
              <Link to="editar">Propor revisão</Link>
            </Button>
          </div>
        </SheetRow>
      )}
    </div>
  );
}

function NoCharter({ project }: { project: Project }) {
  const editable = canEditCharter(project.status);
  return (
    <SheetRow
      className="pt-7 pb-10 md:items-start md:pt-10 md:pb-16"
      margin={<SheetNumber className="text-pauta">1</SheetNumber>}
    >
      <PageTitle project={project} />
      <div className="grid justify-items-start gap-4">
        <h2 className="text-2xl">
          {editable
            ? 'O termo de abertura ainda não foi escrito'
            : 'Este projeto foi arquivado sem termo de abertura'}
        </h2>
        <p className="max-w-prose text-lg text-pretty">
          É o documento que diz o que a pesquisa quer responder e como. Qualquer pessoa da equipe
          pode escrever, e quem orienta aprova.
        </p>
        {editable && (
          <Button className="mt-2" asChild>
            <Link to="editar">Escrever o termo</Link>
          </Button>
        )}
      </div>
    </SheetRow>
  );
}

const PageTitle = ({ project }: { project: Project }) => (
  <title>{`Termo de abertura, ${project.title} | Diário de Bordo`}</title>
);

/** O estado de uma versão na cor do número: azul enquanto se escreve, verde depois do carimbo. */
const numberColor = (version: CharterVersion) => (version.approvedAt ? 'text-selo' : 'text-caneta');

/** Índice das versões: o número, na cor do estado, e o que aconteceu com ela. */
function VersionIndex({ versions, shown }: { versions: CharterVersion[]; shown: CharterVersion }) {
  return (
    <nav aria-label="Versões do termo">
      <ul className="-ml-3 flex flex-wrap gap-x-1 gap-y-1">
        {versions.map((version) => (
          <li key={version.version}>
            <Link
              to={`?versao=${version.version}`}
              aria-current={version === shown ? 'page' : undefined}
              className="canto-peca flex items-baseline gap-2 py-1.5 pr-4.5 pl-3 text-[0.9375rem] leading-snug hover:bg-caneta-clara aria-[current=page]:bg-papel aria-[current=page]:font-semibold"
            >
              <span className="sr-only">Versão</span>
              <span className={cn('font-titulo text-xl font-bold', numberColor(version))}>
                {version.version}
              </span>
              {version.approvedAt
                ? `Aprovada em ${formatMoment(version.approvedAt).day}`
                : version.submittedAt
                  ? 'Espera aprovação'
                  : 'Em escrita'}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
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

  // Enviado, a vez é da orientação. Antes disso, é da equipe, e a orientação só acompanha.
  const mine = version.submittedAt ? approver : !approver;

  return (
    <SheetRow
      turn={mine}
      className={cn(!mine && 'pt-7 md:pt-10')}
      margin={<h2 className="text-lg">{mine ? 'Sua vez' : 'Próximo passo'}</h2>}
    >
      <p className={cn('max-w-prose text-lg text-pretty', mine && 'font-semibold')}>
        {pendingMessage({
          approver,
          incomplete,
          submitted: Boolean(version.submittedAt),
          hasAdvisor: project.team.advisors > 0,
        })}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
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
              <Button variant="outline" disabled={busy}>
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
    </SheetRow>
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
    <SheetRow className="pt-9 md:items-start" margin={<h3 className="text-lg">Aprovação</h3>}>
      <div className="canto-folha grid max-w-xl justify-items-start gap-4 border-2 border-dashed border-selo p-5 sm:p-7">
        <p className="text-pretty">
          Ao aprovar, seu nome, a data e a hora ficam carimbados aqui, e esta versão não muda mais.
        </p>
        <Button variant="seal" disabled={approve.isPending} onClick={() => void onApprove()}>
          Aprovar termo
        </Button>
      </div>
    </SheetRow>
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
  versions,
  version,
  previous,
}: {
  versions: CharterVersion[];
  version: CharterVersion;
  previous: CharterVersion | undefined;
}) {
  const [comparing, setComparing] = useState(true);
  const base = comparing ? previous : undefined;
  const [problem, objective, ...others] = CHARTER_FIELDS;
  const { day, time } = formatMoment(version.updatedAt);

  const text = ({ name, label }: (typeof CHARTER_FIELDS)[number]) => (
    <Section key={name} title={label} empty={!version[name] && !base?.[name]}>
      <p className="whitespace-pre-wrap">
        {base ? <TextDiff before={base[name]} after={version[name]} /> : version[name]}
      </p>
    </Section>
  );

  return (
    <>
      {/* Abertura da folha: que versão é esta, por que existe e como comparar. */}
      <SheetRow
        className="gap-y-5 pt-7 pb-6 md:items-start md:pt-10 md:pb-9"
        margin={<SheetNumber className={numberColor(version)}>{version.version}</SheetNumber>}
      >
        <div className="grid gap-5">
          <div className="grid gap-1.5">
            <h2 className="text-2xl sm:text-3xl">Termo de abertura, versão {version.version}</h2>
            <p className="text-pretty text-tinta-suave">
              Última gravação por {version.updatedBy.name} em {day}, às {time}
            </p>
          </div>
          {versions.length > 1 && <VersionIndex versions={versions} shown={version} />}
          {version.changeReason && (
            <div className="max-w-[68ch] text-[1.0625rem] leading-relaxed">
              <h3 className="text-lg">Por que o termo mudou</h3>
              <p className="mt-1 wrap-break-word whitespace-pre-wrap">{version.changeReason}</p>
            </div>
          )}
          {previous && (
            <label className="flex w-fit cursor-pointer items-center gap-3 font-semibold">
              <input
                type="checkbox"
                className="size-5 shrink-0"
                checked={comparing}
                onChange={(event) => setComparing(event.target.checked)}
              />
              <span>Mostrar o que mudou desde a versão&nbsp;{previous.version}</span>
            </label>
          )}
        </div>
      </SheetRow>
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
        <dl className="grid w-fit gap-x-5 sm:grid-cols-[auto_1fr] sm:gap-y-1">
          <dt className="text-tinta-suave">Início</dt>
          <dd>
            <DayDiff before={base} after={version} field="startDate" />
          </dd>
          <dt className="text-tinta-suave max-sm:mt-2">Previsão de término</dt>
          <dd>
            <DayDiff before={base} after={version} field="expectedEndDate" />
          </dd>
        </dl>
      </Section>
    </>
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
    <SheetRow className="md:py-5" margin={<h3 className="text-lg">{title}</h3>}>
      <div className="max-w-[68ch] text-[1.0625rem] leading-relaxed wrap-break-word">
        {empty ? <p className="text-tinta-suave">Não preenchido</p> : children}
      </div>
    </SheetRow>
  );
}
