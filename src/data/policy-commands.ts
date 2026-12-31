import { apply } from './entrance';
import { allowWeb, askDb, pods, start } from './observe';

const deny = (type: 'Ingress' | 'Egress') => apply(`
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-${type.toLowerCase()}
spec:
  podSelector: {}
  policyTypes:
  - ${type}`);

/** The commands of lesson 9. They were tested together, in this order, on a kind cluster. */
export const commands = {
  ...start,
  pods,
  open: `${askDb('web')}\n${askDb('test')}`,
  deny: deny('Ingress'),
  denied: askDb('web'),
  allow: apply(allowWeb),
  web: askDb('web'),
  test: askDb('test'),
  denyOut: deny('Egress'),
  noName: askDb('web'),
  dns: apply(`
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-dns
spec:
  podSelector: {}
  policyTypes:
  - Egress
  egress:
  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: kube-system
      podSelector:
        matchLabels:
          k8s-app: kube-dns
    ports:
    - protocol: UDP
      port: 53
    - protocol: TCP
      port: 53`),
  nameOnly: `kubectl exec web -- dig +search +short db\n${askDb('web')}`,
  exit: apply(`
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: web-allow-db
spec:
  podSelector:
    matchLabels:
      app: web
  policyTypes:
  - Egress
  egress:
  - to:
    - podSelector:
        matchLabels:
          app: db
    ports:
    - protocol: TCP
      port: 8080`),
  works: askDb('web'),
  list: 'kubectl get networkpolicy',
};
