/** One real line of "hubble observe" from our test, part by part. */
export interface FlowPart {
  id: string;
  /** The word on the button. */
  short: string;
  value: string;
  meaning: string;
  say: string;
  colour: 'plain' | 'blue' | 'green' | 'violet' | 'pink' | 'red';
}

export const flowParts: FlowPart[] = [
  { id: 'time', short: 'Time', value: 'Dec 31 10:43:22.710:', meaning: 'when', say: 'When Hubble saw the packet.', colour: 'plain' },
  { id: 'from', short: 'From', value: 'default/web:39688 (ID:3166)', meaning: 'who: namespace, Pod, port', say: 'Who sends: the namespace, the Pod and the port. ID is the Cilium identity.', colour: 'blue' },
  { id: 'to', short: 'To', value: '-> default/db:8080 (ID:22329)', meaning: 'to whom, and which port', say: 'To whom: the Pod db, on port 8080.', colour: 'violet' },
  { id: 'where', short: 'Where', value: 'to-endpoint', meaning: 'where Hubble saw it', say: 'Where Hubble saw it: on the way into a Pod.', colour: 'pink' },
  { id: 'result', short: 'Result', value: 'FORWARDED', meaning: 'the result', say: 'The result: the packet may go on.', colour: 'green' },
  { id: 'kind', short: 'Kind', value: '(TCP Flags: SYN)', meaning: 'the kind of packet', say: 'The kind of packet. SYN means: a new connection starts.', colour: 'plain' },
];

/** A dropped packet from the same test. */
export const droppedLine: Pick<FlowPart, 'value' | 'colour'>[] = [
  { value: 'Dec 31 10:43:22.794:', colour: 'plain' },
  { value: 'default/test:57066 (ID:9445)', colour: 'blue' },
  { value: '<> default/db:8080 (ID:22329)', colour: 'violet' },
  { value: 'Policy denied', colour: 'pink' },
  { value: 'DROPPED', colour: 'red' },
  { value: '(TCP Flags: SYN)', colour: 'plain' },
];
