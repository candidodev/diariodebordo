import {
  infiniteQueryOptions,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  CharterVersion,
  CreateProjectInput,
  Invitation,
  InviteMemberInput,
  Member,
  Project,
  ProjectEventPage,
  ProjectRole,
  ProjectStatus,
  SaveCharterInput,
  UpdateProjectInput,
} from '@diario/shared';
import { api } from './api';

export const projectsQuery = queryOptions({
  queryKey: ['projects'],
  queryFn: () => api<Project[]>('GET', '/projects'),
});

export const invitationsQuery = queryOptions({
  queryKey: ['invitations'],
  queryFn: () => api<Invitation[]>('GET', '/invitations'),
});

export const projectQuery = (id: string) =>
  queryOptions({
    queryKey: ['project', id],
    queryFn: () => api<Project>('GET', `/projects/${id}`),
  });

export const membersQuery = (id: string) =>
  queryOptions({
    queryKey: ['project', id, 'members'],
    queryFn: () => api<Member[]>('GET', `/projects/${id}/members`),
  });

export const charterQuery = (id: string) =>
  queryOptions({
    queryKey: ['project', id, 'charter'],
    queryFn: () => api<CharterVersion[]>('GET', `/projects/${id}/charter`),
  });

export const eventsQuery = (id: string) =>
  infiniteQueryOptions({
    queryKey: ['project', id, 'events'],
    queryFn: ({ pageParam }) =>
      api<ProjectEventPage>(
        'GET',
        `/projects/${id}/events${pageParam === null ? '' : `?before=${pageParam}`}`,
      ),
    initialPageParam: null as number | null,
    getNextPageParam: (page) => page.nextBefore,
  });

/** Depois de qualquer mudança, recarrega tudo do projeto e a lista, que mostra o próximo passo. */
function useProjectMutation<Input, Output>(
  id: string,
  mutationFn: (input: Input) => Promise<Output>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['project', id] }),
        queryClient.invalidateQueries({ queryKey: projectsQuery.queryKey }),
      ]),
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => api<Project>('POST', '/projects', input),
    onSuccess: (project) => {
      queryClient.setQueryData(projectQuery(project.id).queryKey, project);
      return queryClient.invalidateQueries({ queryKey: projectsQuery.queryKey });
    },
  });
}

export function useAnswerInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, answer }: { projectId: string; answer: 'accept' | 'decline' }) =>
      api<undefined>('POST', `/invitations/${projectId}/${answer}`),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: invitationsQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: projectsQuery.queryKey }),
      ]),
  });
}

export const useUpdateProject = (id: string) =>
  useProjectMutation(id, (input: UpdateProjectInput) =>
    api<Project>('PATCH', `/projects/${id}`, input),
  );

export const useChangeStatus = (id: string) =>
  useProjectMutation(id, (status: ProjectStatus) =>
    api<Project>('POST', `/projects/${id}/status`, { status }),
  );

export const useInviteMember = (id: string) =>
  useProjectMutation(id, (input: InviteMemberInput) =>
    api<Member[]>('POST', `/projects/${id}/members`, input),
  );

export const useChangeRole = (id: string) =>
  useProjectMutation(id, ({ userId, role }: { userId: string; role: ProjectRole }) =>
    api<Member[]>('PATCH', `/projects/${id}/members/${userId}`, { role }),
  );

export const useRemoveMember = (id: string) =>
  useProjectMutation(id, (userId: string) =>
    api<Member[]>('DELETE', `/projects/${id}/members/${userId}`),
  );

const pendingPath = (id: string) => `/projects/${id}/charter/pending`;

export const useSaveCharter = (id: string) =>
  useProjectMutation(id, (input: SaveCharterInput) =>
    api<CharterVersion>('PUT', pendingPath(id), input),
  );

export const useSubmitCharter = (id: string) =>
  useProjectMutation(id, (expectedRevision: number) =>
    api<CharterVersion>('POST', `${pendingPath(id)}/submit`, { expectedRevision }),
  );

export const useApproveCharter = (id: string) =>
  useProjectMutation(id, (expectedRevision: number) =>
    api<CharterVersion>('POST', `${pendingPath(id)}/approve`, { expectedRevision }),
  );

export const useDiscardCharter = (id: string) =>
  useProjectMutation(id, (expectedRevision: number) =>
    api<undefined>('DELETE', `${pendingPath(id)}?expectedRevision=${expectedRevision}`),
  );
