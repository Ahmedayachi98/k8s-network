import type { District } from '../components/city/layouts';

/**
 * The whole course. To publish a lesson, create src/pages/lessons/<slug>.astro
 * and change its status to "open". The course list, the map and the footer follow.
 */
export interface Lesson {
  number: number;
  part: number;
  title: string;
  summary: string;
  status: 'open' | 'coming soon';
  /** The last part of the lesson's URL. */
  slug: string;
  /** The district of the home page map that belongs to this lesson, if it has one. */
  district?: District;
}

export interface Part {
  number: number;
  title: string;
  summary: string;
  colour: 'green' | 'blue' | 'violet' | 'pink';
}

export const parts: Part[] = [
  { number: 1, title: 'Inside the cluster', summary: 'How each Pod gets an address and reaches other Pods.', colour: 'green' },
  { number: 2, title: 'Find your app', summary: 'How one stable name and address lead to the right Pods.', colour: 'blue' },
  { number: 3, title: 'Enter the cluster', summary: 'How requests from outside reach your app.', colour: 'violet' },
  { number: 4, title: 'Secure and observe', summary: 'How to control traffic, see it, and find problems.', colour: 'pink' },
];

export const lessons: Lesson[] = [
  {
    number: 1, part: 1, status: 'open', slug: 'how-pods-communicate', district: 'pods',
    title: 'How Pods Communicate',
    summary: 'Every Pod has its own IP and can reach Pods on other nodes.',
  },
  {
    number: 2, part: 1, status: 'open', slug: 'cni',
    title: 'CNI: How a Pod Gets Its Network',
    summary: 'A CNI plugin connects each new Pod to the network.',
  },
  {
    number: 3, part: 2, status: 'open', slug: 'service', district: 'service',
    title: 'What Is a Service?',
    summary: 'One stable address in front of Pods that come and go.',
  },
  {
    number: 4, part: 2, status: 'open', slug: 'dns', district: 'dns',
    title: 'DNS: From Name to Address',
    summary: 'Pods ask for a name, and DNS gives them an address.',
  },
  {
    number: 5, part: 2, status: 'open', slug: 'service-types', district: 'types',
    title: 'Service Types: Who Can Reach Your App?',
    summary: 'The type decides if clients can connect from inside or outside.',
  },
  {
    number: 6, part: 3, status: 'open', slug: 'ingress',
    title: 'Ingress: The Web Entrance',
    summary: 'One entrance sends web requests to the right Service.',
  },
  {
    number: 7, part: 3, status: 'open', slug: 'gateway-api', district: 'gateway',
    title: 'Gateway API: The New Entrance',
    summary: 'A newer way to bring traffic in, with Gateways and routes.',
  },
  {
    number: 8, part: 3, status: 'open', slug: 'gateway-api-in-practice',
    title: 'Gateway API in Practice: TLS, Filters and Canary',
    summary: 'Use HTTPS, change requests, and test a new version with a little traffic.',
  },
  {
    number: 9, part: 4, status: 'open', slug: 'network-policy', district: 'policy',
    title: 'NetworkPolicy: Who Can Talk to Whom?',
    summary: 'Rules choose which connections to and from a Pod are allowed.',
  },
  {
    number: 10, part: 4, status: 'coming soon', slug: 'cilium-ebpf', district: 'cilium',
    title: 'Cilium and eBPF: Networking in the Kernel',
    summary: 'Cilium uses eBPF to handle packets inside the Linux kernel.',
  },
  {
    number: 11, part: 4, status: 'coming soon', slug: 'hubble', district: 'hubble',
    title: 'Hubble: See Your Traffic',
    summary: 'See which Pods talk to each other, and which packets are dropped.',
  },
  {
    number: 12, part: 4, status: 'coming soon', slug: 'troubleshooting', district: 'path',
    title: 'Troubleshooting: Where Did My Packet Stop?',
    summary: 'Check the path step by step until you find the problem.',
  },
];

/** Path below the site base, or undefined while the lesson is not open. */
export const lessonPath = ({ status, slug }: Lesson) => (status === 'open' ? `lessons/${slug}/` : undefined);

export function lessonOf(district: District): Lesson {
  const lesson = lessons.find((item) => item.district === district);
  if (!lesson) throw new Error(`No lesson has the map district "${district}"`);
  return lesson;
}
