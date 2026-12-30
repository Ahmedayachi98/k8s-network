/** The commands of lesson 1. They were tested together, in this order, on a kind cluster. */
const image = 'registry.k8s.io/e2e-test-images/agnhost:2.68.0';

export const commands = {
  before: 'kubectl config current-context',
  create: `kind create cluster --name k8s-network-test --config - <<'EOF'
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
  - role: control-plane
  - role: worker
  - role: worker
EOF`,
  context: 'kubectl config current-context',
  nodes: `kubectl wait --for=condition=Ready nodes --all --timeout=120s
kubectl get nodes -o wide`,
  pods: `kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: pod-a
spec:
  nodeName: k8s-network-test-worker
  containers:
    - name: app
      image: ${image}
      args: [netexec, --http-port=8080, --udp-port=-1]
    - name: helper
      image: ${image}
      args: [netexec, --http-port=9090, --udp-port=-1]
---
apiVersion: v1
kind: Pod
metadata:
  name: pod-b
spec:
  nodeName: k8s-network-test-worker
  containers:
    - name: app
      image: ${image}
      args: [netexec, --http-port=8080, --udp-port=-1]
---
apiVersion: v1
kind: Pod
metadata:
  name: pod-c
spec:
  nodeName: k8s-network-test-worker2
  containers:
    - name: app
      image: ${image}
      args: [netexec, --http-port=8080, --udp-port=-1]
EOF`,
  wait: 'kubectl wait --for=condition=Ready pod/pod-a pod/pod-b pod/pod-c --timeout=180s',
  localhost: 'kubectl exec pod-a -c app -- curl -s http://localhost:9090/hostname',
  list: 'kubectl get pods -o wide',
  sameNode: `POD_B_IP=$(kubectl get pod pod-b -o jsonpath='{.status.podIP}')
kubectl exec pod-a -c app -- curl -s http://$POD_B_IP:8080/hostname`,
  remote: `POD_C_IP=$(kubectl get pod pod-c -o jsonpath='{.status.podIP}')
kubectl exec pod-a -c app -- curl -s http://$POD_C_IP:8080/clientip`,
  cleanup: 'kind delete cluster --name k8s-network-test',
  goBack: 'kubectl config use-context OLD_CONTEXT',
};
