import type { SceneMoment } from './scenes';
import { showScene } from './scenes';
import { startStory } from './story';

type Exit = 'open' | 'closed';
interface Gates { web?: Exit; api?: Exit; test?: Exit; db?: 'open' | 'closed' | 'web' | 'test' }

const all = 'web api test db';
/** A gate that is not named is open. */
const gates = (text: string, state: Gates, lit: string, more: Partial<SceneMoment> & { board?: string } = {}): SceneMoment => {
  const { web = 'open', api = 'open', test = 'open', db = 'open' } = state;
  const { board = '', ...rest } = more;
  return { scene: 'gates', text, lit, when: `web-${web} api-${api} test-${test} db-${db} ${board}`, ...rest };
};
const packet = (trip: string) => ({ trip, kind: 'packet' }) as const;
const blocked = (trip: string) => ({ trip, kind: 'blocked' }) as const;

const webPasses = gates('The request comes from web. The entry gate of db opens.', { db: 'web' }, 'web db', { ...packet('web'), board: 'policy-web' });
const testStops = gates('The request comes from test. It stops at the entry gate of db.', { db: 'test' }, 'test db', { ...blocked('test-entry'), board: 'policy-web' });
const shut = { web: 'closed', api: 'closed', test: 'closed', db: 'closed' } as const;

const story: SceneMoment[][] = [
  [
    gates('No policy: all gates are open. web can reach db.', {}, 'web db', packet('web')),
    gates('api can reach db.', {}, 'api db', packet('api')),
    gates('test can reach db too.', {}, 'test db', packet('test')),
  ],
  [
    gates('A policy selects db by its label: app=db. Now the entry gate of db is closed.', { db: 'closed' }, 'db', { board: 'policy-empty' }),
    gates('Nothing is allowed yet, so web stops at the entry gate of db.', { db: 'closed' }, 'web db', { ...blocked('web-entry'), board: 'policy-empty' }),
  ],
  [],
  [
    gates('Ingress: into db. Egress: out of web. Both gates are open, so the request arrives.', { db: 'web' }, 'web db', { ...packet('web'), board: 'policy-web' }),
    gates('The answer comes back. It needs no rule of its own.', { db: 'web' }, 'web db', { trip: 'answer', board: 'policy-web' }),
    gates('db still allows web. But now the exit gate of web is closed, and the request stops there.', { web: 'closed', db: 'web' }, 'web db', { ...blocked('web-exit'), board: 'policy-web policy-exit' }),
  ],
  [
    gates('Default deny: a policy for all Pods that allows nothing. All gates are closed.', shut, all, { board: 'policy-deny' }),
    gates('Now add allow rules. They open the exit gate of web and the entry gate of db.', { ...shut, web: 'open', db: 'web' }, 'web db', { ...packet('web'), board: 'policy-deny policy-pair' }),
    gates('No rule allows test. It stops at its own exit gate.', { ...shut, web: 'open', db: 'test' }, 'test', { ...blocked('test-exit'), board: 'policy-deny policy-pair' }),
  ],
  [],
  [],
  [webPasses, testStops],
];

const choices: Record<string, SceneMoment[]> = {
  web: [webPasses],
  test: [testStops],
  blocked: [
    { scene: 'dns', trip: 'ask-stop', kind: 'blocked', lit: '', when: 'dns-closed', text: 'web asks DNS for “db”. The question stops at the exit gate of web.' },
    { scene: 'dns', lit: '', when: 'dns-closed lost', text: 'The road to db is allowed, but web does not know the address.' },
  ],
  allowed: [
    { scene: 'dns', trip: 'ask', lit: '', when: 'dns-open', text: 'DNS is allowed. web asks for “db”.' },
    { scene: 'dns', trip: 'told', lit: '', when: 'dns-open', text: 'DNS answers with the address.' },
    { scene: 'dns', trip: 'dns-web', kind: 'packet', lit: '', when: 'dns-open', text: 'Now the request goes out of web and into db.' },
  ],
  nobody: [gates('The policy says: only web. But nothing enforces it, so test reaches db.', {}, 'test db', { ...packet('test'), board: 'policy-web nobody' })],
  enforced: [gates('The CNI plugin enforces the policy. test stops at the entry gate of db.', { db: 'test' }, 'test db', { ...blocked('test-entry'), board: 'policy-web guard' })],
};

export function startPolicyMap(root: HTMLElement): void {
  startStory<SceneMoment>(root, {
    moments: (step, choice) => choices[choice] ?? story[step]!,
    switchIn: { 2: 'from', 5: 'dns', 6: 'guard' },
    show: showScene,
  });
}
