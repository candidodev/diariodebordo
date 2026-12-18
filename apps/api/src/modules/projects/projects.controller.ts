import type {
  ChangeStatusInput,
  CreateProjectInput,
  EventQuery,
  UpdateProjectInput,
} from '@diario/shared';
import type { RouteInput } from '../../http/route.ts';
import type { ProjectsService } from './projects.service.ts';

type Input<Body = unknown, Query = unknown> = RouteInput<unknown, Query, Body>;

export function createProjectsController(service: ProjectsService) {
  return {
    create: ({ user, body }: Input<CreateProjectInput>) => service.create(user, body),
    list: ({ user }: Input) => service.list(user),
    get: ({ access }: Input) => service.get(access),
    update: ({ access, body }: Input<UpdateProjectInput>) => service.update(access, body),
    changeStatus: ({ access, body }: Input<ChangeStatusInput>) =>
      service.changeStatus(access, body.status),
    listEvents: ({ access, query }: Input<unknown, EventQuery>) =>
      service.listEvents(access, query),
  };
}

export type ProjectsController = ReturnType<typeof createProjectsController>;
