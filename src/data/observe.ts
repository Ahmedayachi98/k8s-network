import { cluster } from './entrance';

/** Shared by the commands of lessons 3 and 9 to 12: the same Pods, the same checks, the same clean up. */
export const agnhost = 'registry.k8s.io/e2e-test-images/agnhost:2.68.0';
export const tested = '31 December 2026';

/** Lessons 10 and 11. The Cilium documentation lists Kubernetes 1.33 to 1.36 as tested with this version. */
export const cilium = {
  version: '1.20.6',
  cli: 'v0.20.3',
  kubernetes: 'v1.36.4',
  node: 'kindest/node:v1.36.4@sha256:099e049362a1526b2db71494e1947aae99bd16290d7c895f2b7ea312e3cbfaed',
};

export const start = {
  before: cluster.before,
  create: 'kind create cluster --name k8s-network-test',
  context: cluster.context,
  ready: cluster.ready,
  cleanup: cluster.cleanup,
  goBack: cluster.goBack,
};

/** A cluster without its default CNI plugin, for Cilium. */
export const withoutCni = (nodes: ('control-plane' | 'worker')[]) => `kind create cluster --name k8s-network-test --image ${cilium.node} --config=- <<EOF
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
networking:
  disableDefaultCNI: true
nodes:
${nodes.map((role) => `- role: ${role}`).join('\n')}
EOF`;

/** "web" and "test" only send requests. "db" answers with its name. */
export const pods = `kubectl run db --image=${agnhost} --labels=app=db --port=8080 --expose -- netexec --http-port=8080
kubectl run web --image=${agnhost} --labels=app=web -- pause
kubectl run test --image=${agnhost} --labels=app=test -- pause
kubectl wait --for=condition=Ready pod --all --timeout=300s`;

/** One request from a Pod to db. It gives up after 3 seconds. */
export const askDb = (from: string, namespace = '') =>
  `kubectl exec ${namespace && `-n ${namespace} `}${from} -- curl -sS -m 3 -w '\\n' http://db:8080/hostname`;

export const allowWeb = `
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: db-allow-web
spec:
  podSelector:
    matchLabels:
      app: db
  policyTypes:
  - Ingress
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: web
    ports:
    - protocol: TCP
      port: 8080`;
