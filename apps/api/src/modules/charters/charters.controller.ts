import type { CharterRevisionInput, SaveCharterInput } from '@diario/shared';
import type { RouteInput } from '../../http/route.ts';
import type { ChartersService } from './charters.service.ts';

type Input<Body = unknown, Query = unknown> = RouteInput<unknown, Query, Body>;

export function createChartersController(service: ChartersService) {
  return {
    list: ({ access }: Input) => service.list(access),
    save: ({ access, body }: Input<SaveCharterInput>) => service.save(access, body),
    submit: ({ access, body }: Input<CharterRevisionInput>) =>
      service.submit(access, body.expectedRevision),
    approve: ({ access, body }: Input<CharterRevisionInput>) =>
      service.approve(access, body.expectedRevision),
    discard: ({ access, query }: Input<unknown, CharterRevisionInput>) =>
      service.discard(access, query.expectedRevision),
  };
}

export type ChartersController = ReturnType<typeof createChartersController>;
