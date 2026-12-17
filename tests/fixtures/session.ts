import { Context } from '@deepseek-ai/cordis'
import { buildSessionHeader, checkSessionLog, type SessionId } from '@deepseek-ai/dsh-session'
import { ArraySessionData } from '@deepseek-ai/dsh-session-data'
import PersistedSessionDataService from '@deepseek-ai/dsh-session-data-persisted'
import { Session } from '@deepseek-ai/dsh-session-store'

// Detached, store-less Sessions over in-memory array data bound to a provider
// instance, as the 0.3 session-data-service-binding upgrade guide prescribes.
const service = new PersistedSessionDataService(new Context())

export function detachedSession(id: SessionId): Session {
  const header = buildSessionHeader(id)
  return Session.fromData(new ArraySessionData(checkSessionLog(id, header, [], undefined, 'snapshot'), service), { mode: 'create' })
}
