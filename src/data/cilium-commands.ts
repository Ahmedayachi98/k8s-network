import { apply, whoami } from './entrance';
import { agnhost, cilium, start, withoutCni } from './observe';

const status = (from: string, method: string, path = '/products') =>
  `kubectl exec ${from} -- curl -sS -m 3 -o /dev/null -w '%{http_code}\\n' -X ${method} http://api${path}`;

/** The commands of lesson 10. They were tested together, in this order, on a kind cluster. */
export const commands = {
  ...start,
  create: withoutCni(['control-plane', 'worker']),
  notReady: 'kubectl get nodes',
  install: `cilium install --version ${cilium.version}`,
  wait: 'cilium status --wait',
  nodes: 'kubectl get nodes',
  agents: 'kubectl get pods -n kube-system -l k8s-app=cilium -o wide',
  pods: `kubectl run api --image=${whoami} --labels=app=api --port=80 --expose
kubectl run web --image=${agnhost} --labels=app=web -- pause
kubectl run test --image=${agnhost} --labels=app=test -- pause
kubectl wait --for=condition=Ready pod --all --timeout=300s`,
  open: `${status('web', 'GET')}\n${status('web', 'DELETE')}`,
  rule: apply(`
apiVersion: cilium.io/v2
kind: CiliumNetworkPolicy
metadata:
  name: api-read-only
spec:
  endpointSelector:
    matchLabels:
      app: api
  ingress:
  - fromEndpoints:
    - matchLabels:
        app: web
    toPorts:
    - ports:
      - port: "80"
        protocol: TCP
      rules:
        http:
        - method: GET
          path: /products`),
  get: status('web', 'GET'),
  /** Only for a computer where a VPN set this value to 1: the new nodes copy it, and the way to Envoy fails. */
  mark: `for node in $(kind get nodes --name k8s-network-test); do
  docker exec "$node" sysctl net.ipv4.conf.all.src_valid_mark
done`,
  markFix: `for node in $(kind get nodes --name k8s-network-test); do
  docker exec "$node" sysctl -w net.ipv4.conf.all.src_valid_mark=0
done`,
  delete: status('web', 'DELETE'),
  reason: `kubectl exec web -- curl -sS -m 3 -X DELETE http://api/products`,
  test: status('test', 'GET'),
  identity: 'kubectl get ciliumendpoints',
  replace: `kubectl delete pod web
kubectl run web --image=${agnhost} --labels=app=web -- pause
kubectl wait --for=condition=Ready pod web --timeout=60s`,
  identityAgain: 'kubectl get ciliumendpoints',
  getAgain: status('web', 'GET'),
};
