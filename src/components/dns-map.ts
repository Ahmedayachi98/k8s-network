import { ips } from './city/layouts';
import type { SceneMoment } from './scenes';
import { showScene } from './scenes';
import { startStory } from './story';

/** The three trips. "ask" is the name that the Pod uses. */
const question = (ask: string, text: string, when = 'same'): SceneMoment => ({
  scene: 'map', when, trip: 'question', lit: 'web question dns', words: { ask, reply: '…' }, text,
});
const answer = (ask: string, reply: string, text: string, when = 'same'): SceneMoment => ({
  scene: 'map', when, trip: 'answer', lit: 'web ask answer dns', words: { ask, reply }, text,
});
const request = (ask: string, text: string, when = 'same'): SceneMoment => ({
  scene: 'map', when, trip: 'request', kind: 'packet', lit: 'web request service db', words: { ask, reply: ips.dbService }, text,
});

const lookup = [
  question('db', 'Trip 1: web asks the DNS Service. A CoreDNS Pod gets the question.'),
  answer('db', ips.dbService, `Trip 2: the answer is ${ips.dbService}, the IP of the Service.`),
];
const send = request('db', 'Trip 3: the request goes to the Service db, then to its Pod. Not through DNS.');

const name = (lit: string, text: string): SceneMoment => ({ scene: 'name', lit, text });
const endings = (namespace: string) => ({ first: `${namespace}.svc.cluster.local`, second: 'svc.cluster.local', third: 'cluster.local' });
const search = (lit: string, when: string, namespace: string, text: string): SceneMoment => ({
  scene: 'search', lit, when, words: endings(namespace), text,
});

const story: SceneMoment[][] = [
  [{ scene: 'map', when: 'same', lit: 'web ask service db', words: { ask: 'db', reply: '…' }, text: 'Pod web needs the Service db. It knows only the name.' }],
  lookup,
  [send],
  [
    name('service', 'db is the name of the Service.'),
    name('service namespace', 'shop is the namespace of the Service.'),
    name('service namespace svc', 'svc says that this is the name of a Service.'),
    name('service namespace svc domain', 'cluster.local is the cluster domain. This is the usual one.'),
  ],
  [
    question('db', 'web and db are in the same namespace, shop. The short name “db” is enough.'),
    answer('db', ips.dbService, `DNS finds db in the namespace shop: ${ips.dbService}.`),
    request('db', 'It works. web sends its request to the Service db.'),
  ],
  [search('try0', 'yes0 found', 'shop', 'The Pod adds the first ending. This name exists, so it stops here.')],
  [...lookup, send],
];

const otherNamespace: Record<number, SceneMoment[]> = {
  4: [
    question('db', 'Now web is in the namespace blog. It asks for the short name “db”.', 'other'),
    answer('db', 'not found', 'It fails. There is no Service db in the namespace blog.', 'other failed'),
    question('db.shop', 'web asks again, with the namespace: “db.shop”.', 'other'),
    answer('db.shop', ips.dbService, `Now DNS finds it: ${ips.dbService}.`, 'other'),
    request('db.shop', 'It works. web can reach a Service in another namespace.', 'other'),
  ],
  5: [
    search('try0', 'no0', 'blog', 'From the namespace blog, the first ending is different. This name does not exist.'),
    search('try0 try1', 'no0 no1', 'blog', 'The second ending does not work.'),
    search('try0 try1 try2', 'no0 no1 no2 lost', 'blog', 'No ending works, so the short name fails.'),
  ],
};

export function startDnsMap(root: HTMLElement): void {
  startStory<SceneMoment>(root, {
    moments: (step, choice) => (choice === 'other' && otherNamespace[step]) || story[step]!,
    switchIn: [4, 5],
    show: showScene,
  });
}
