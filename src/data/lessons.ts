export interface Lesson {
  title: string;
  summary: string;
  /** Path below the site base. Lessons without a path are not published yet. */
  path?: string;
}

export const lessons: Lesson[] = [
  { title: 'Pod to Pod', summary: 'How two Pods talk to each other.' },
  {
    title: 'Service',
    summary: 'One stable address in front of Pods that come and go.',
    path: 'lessons/service/',
  },
  { title: 'DNS', summary: 'How names become addresses inside a cluster.' },
  { title: 'Service types', summary: 'Who can reach a Service, and from where.' },
  { title: 'Ingress and Gateway API', summary: 'How web traffic enters the cluster.' },
  { title: 'NetworkPolicy', summary: 'How to choose which traffic is allowed.' },
];
