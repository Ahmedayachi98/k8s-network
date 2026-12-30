/** The commands of lesson 2. They were tested together, in this order, on a kind cluster. */
const node = 'k8s-network-test-control-plane';

export const commands = {
  before: 'kubectl config current-context',
  create: 'kind create cluster --name k8s-network-test',
  context: 'kubectl config current-context',
  ready: 'kubectl wait --for=condition=Ready nodes --all --timeout=120s',
  plugin: 'kubectl get pods -n kube-system -l app=kindnet -o wide',
  config: `docker exec ${node} ls /etc/cni/net.d
docker exec ${node} cat /etc/cni/net.d/10-kindnet.conflist`,
  binaries: `docker exec ${node} ls /opt/cni/bin`,
  pod: `kubectl run web --image=registry.k8s.io/e2e-test-images/agnhost:2.68.0 -- netexec --http-port=8080
kubectl wait --for=condition=Ready pod/web --timeout=180s`,
  eth0: 'kubectl exec web -- ip addr show eth0',
  veth: `NUMBER=$(kubectl exec web -- cat /sys/class/net/eth0/iflink)
docker exec ${node} ip link show | grep "^$NUMBER:"`,
  route: `docker exec ${node} ip route`,
  cleanup: 'kind delete cluster --name k8s-network-test',
  goBack: 'kubectl config use-context OLD_CONTEXT',
};
