/** The path of a packet, station by station. Used by the drawing, the game and the cheat sheet of lesson 12. */
export interface PathStation {
  id: 'pod' | 'cni' | 'service' | 'dns' | 'gateway' | 'policy';
  name: string;
  question: string;
  command: string;
  lesson: number;
}

export const stations: PathStation[] = [
  { id: 'pod', name: 'Pod', question: 'Is it running and ready?', command: 'kubectl get pods -o wide', lesson: 1 },
  { id: 'cni', name: 'CNI', question: 'Do the nodes have a network?', command: 'kubectl get nodes', lesson: 2 },
  { id: 'service', name: 'Service', question: 'Does it lead to the right Pods?', command: 'kubectl get endpointslices', lesson: 3 },
  { id: 'dns', name: 'DNS', question: 'Does the name give an address?', command: 'kubectl exec web -- dig +search +short db', lesson: 4 },
  { id: 'gateway', name: 'Gateway', question: 'Does a route lead to a Service?', command: 'kubectl describe httproute', lesson: 7 },
  { id: 'policy', name: 'NetworkPolicy', question: 'Is this connection allowed?', command: 'kubectl describe networkpolicy', lesson: 9 },
];
