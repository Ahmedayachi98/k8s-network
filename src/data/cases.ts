import type { PathStation } from './stations';

type Id = PathStation['id'];

/** One broken case of the game in lesson 12. The symptoms and the clues are real output from our tests. */
export interface Case {
  title: string;
  story: string;
  symptom: string;
  /** One more look, when the symptom alone is not enough. */
  clue?: string;
  answer: Id;
  /** A friendly hint for each wrong station. */
  hints: Partial<Record<Id, string>>;
  found: string;
  why: string;
  /** Shown when several cases have the same symptom. */
  same?: string;
  lesson: number;
}

const ask = `$ kubectl exec web -- curl -sS -m 3 http://db:8080/hostname`;
const refused = `${ask}
curl: (7) Failed to connect to db port 8080 after 1 ms: Could not connect to server`;

export const cases: Case[] = [
  {
    title: 'The empty list',
    story: 'web asks db. The “no” comes at once.',
    symptom: refused,
    clue: `$ kubectl get endpointslices
NAME       PORTS     ENDPOINTS
db-cjrl5   <unset>   <unset>

$ kubectl get pods --show-labels
NAME   READY   STATUS    LABELS
db     1/1     Running   app=db
web    1/1     Running   app=web

$ kubectl get service -o wide
NAME   SELECTOR
db     app=database`,
    answer: 'service',
    hints: {
      pod: 'The Pod db is running and ready: 1/1. Look at the first list: which Pods does the Service know?',
      cni: 'Both Pods are running and ready, so they have a network. Look at the EndpointSlice.',
      dns: 'The name db gave an address. If not, the error would speak about the name.',
      policy: 'A policy often gives a timeout. Here, the “no” came at once.',
      gateway: 'This request starts and ends inside the cluster. It does not use the Gateway, so it cannot stop there.',
    },
    found: 'The Service finds no Pod.',
    why: 'Its selector is app=database, but the Pod has the label app=db. So the EndpointSlice is empty.',
    same: 'The next two cases give the same error. Look at the EndpointSlice first: it shows which Pods and which port the Service uses.',
    lesson: 3,
  },
  {
    title: 'The wrong door',
    story: 'web asks db. It is the same error as in case 1.',
    symptom: refused,
    clue: `$ kubectl get endpointslices
NAME       PORTS   ENDPOINTS
db-hml5j   9090    10.244.0.12

$ kubectl get pods -o wide
NAME   READY   STATUS    IP
db     1/1     Running   10.244.0.12
web    1/1     Running   10.244.0.11

The app in db listens on port 8080.`,
    answer: 'service',
    hints: {
      pod: 'The Pod is ready, and the app listens on port 8080. Compare this number with the EndpointSlice.',
      cni: 'Both Pods have an IP, so the CNI plugin did its work.',
      dns: 'The name db gave an address. The problem comes later.',
      policy: 'A policy often gives a timeout. Here, the “no” came at once.',
      gateway: 'This request starts and ends inside the cluster. It does not use the Gateway, so it cannot stop there.',
    },
    found: 'The Service uses the wrong port.',
    why: 'Its targetPort is 9090, but the app listens on 8080. The packet finds the right Pod, but nobody listens at this door.',
    same: 'This time, the EndpointSlice is not empty. The Pod is right, but the port is wrong.',
    lesson: 3,
  },
  {
    title: 'Not ready yet',
    story: 'The same error again. But now the EndpointSlice looks good.',
    symptom: refused,
    clue: `$ kubectl get endpointslices
NAME       PORTS   ENDPOINTS
db-dwq4c   8080    10.244.0.14

$ kubectl get pods -o wide
NAME   READY   STATUS    IP
db     0/1     Running   10.244.0.14
web    1/1     Running   10.244.0.13

The app in db listens on port 8080.`,
    answer: 'pod',
    hints: {
      service: 'The Service has the right Pod and the right port. Now look closely at the list of Pods.',
      cni: 'Both Pods have an IP, so the CNI plugin did its work. Look at the column READY.',
      dns: 'The name db gave an address. The problem comes later.',
      policy: 'A policy often gives a timeout. Here, the “no” came at once.',
      gateway: 'This request starts and ends inside the cluster. It does not use the Gateway, so it cannot stop there.',
    },
    found: 'The Pod is running, but it is not ready.',
    why: 'READY shows 0/1: its readiness check fails. So the Service sends no traffic to it. “kubectl describe pod db” shows the reason.',
    same: 'Be careful: this table also shows Pods that are not ready. So look at the EndpointSlice first, and then at the column READY of the Pods.',
    lesson: 3,
  },
  {
    title: 'Who is db?',
    story: 'This web runs in the namespace blog. The Pod db and its Service are in the namespace shop.',
    symptom: `$ kubectl exec -n blog web -- curl -sS -m 3 http://db:8080/hostname
curl: (6) Could not resolve host: db`,
    clue: `$ kubectl get pods -n shop
NAME   READY   STATUS
db     1/1     Running

$ kubectl get service -n shop
NAME   TYPE        PORT(S)
db     ClusterIP   8080/TCP`,
    answer: 'dns',
    hints: {
      service: 'The Service db is fine. With the right address, the packet passes here. But web does not have an address yet.',
      policy: 'A blocked question to DNS often gives a timeout. Here, an answer came: this name does not exist.',
      pod: 'The Pod db is running and ready: 1/1. The error is about the name, not about the Pod.',
      cni: 'web got an answer from DNS, so the network works.',
      gateway: 'This request starts and ends inside the cluster. It does not use the Gateway, so it cannot stop there.',
    },
    found: 'The short name is only for the same namespace.',
    why: 'From blog, the short name db means: db in blog. There is none. Use the longer name db.shop.',
    lesson: 4,
  },
  {
    title: 'The wrong track',
    story: 'A client outside the cluster asks for shop.example.com. A web server answers, but with an error.',
    symptom: `$ curl -sS -w 'HTTP %{http_code}' http://shop.example.com:8080/
HTTP 500`,
    clue: `$ kubectl describe httproute shop
Accepted=True
ResolvedRefs=False BackendNotFound:
  Cannot load HTTPBackendRef default/api: service port 8081 not found

$ kubectl get service api
NAME   TYPE        PORT(S)
api    ClusterIP   80/TCP

$ kubectl exec web -- curl -sS -m 3 -o /dev/null -w 'HTTP %{http_code}' http://api:80/
HTTP 200`,
    answer: 'gateway',
    hints: {
      service: 'Close! But the Service itself is fine: inside the cluster, it answers on port 80. Who asks for port 8081?',
      pod: 'The Pod is fine: inside the cluster, the app answers with 200. Read the status of the HTTPRoute.',
      cni: 'An HTTP code came back, so the packet reached a web server. The network works.',
      dns: 'An HTTP code came back, so the client already found the entrance.',
      policy: 'A blocked packet often gives a timeout. Here, a web server answered.',
    },
    found: 'The route points to a wrong port.',
    why: 'The HTTPRoute sends to port 8081 of the Service api, but this Service has only port 80. The status says it: ResolvedRefs=False. With a wrong Service name, we got the same 500.',
    lesson: 7,
  },
  {
    title: 'Silence',
    story: 'web asks db. There is no “no”. There is nothing.',
    symptom: `${ask}
curl: (28) Connection timed out after 3002 milliseconds`,
    clue: `$ kubectl get endpointslices
NAME       PORTS   ENDPOINTS
db-kfqrt   8080    10.244.0.17

$ kubectl get pods -o wide
NAME   READY   STATUS    IP
db     1/1     Running   10.244.0.17
web    1/1     Running   10.244.0.16

$ kubectl get nodes
NAME                             STATUS
k8s-network-test-control-plane   Ready

$ kubectl get networkpolicy
NAME       POD-SELECTOR
db-entry   app=db`,
    answer: 'policy',
    hints: {
      service: 'The EndpointSlice has the right Pod and the right port. The Service is fine.',
      pod: 'Both Pods are running and ready: 1/1.',
      cni: 'A good idea: this can also give a timeout. But the node is Ready, and both Pods have an IP. The CNI plugin did its work. What else can drop a packet in silence?',
      dns: 'The name gave an address. curl says “Connection timed out”, not “Resolving timed out”.',
      gateway: 'This request starts and ends inside the cluster. It does not use the Gateway, so it cannot stop there.',
    },
    found: 'A NetworkPolicy blocks the request.',
    why: 'A policy covers incoming traffic for db, but no rule allows web. The packet is dropped at the entry gate of db, and nobody tells web. “kubectl describe networkpolicy” shows the rules.',
    lesson: 9,
  },
];
