/** The commands of lesson 5. They were tested together, in this order, on a kind cluster. */
const image = 'registry.k8s.io/e2e-test-images/agnhost:2.68.0';

export const commands = {
  before: 'kubectl config current-context',
  create: `kind create cluster --name k8s-network-test --config=- <<EOF
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
- role: control-plane
  extraPortMappings:
  - containerPort: 30080
    hostPort: 30080
    listenAddress: "127.0.0.1"
- role: worker
EOF`,
  context: 'kubectl config current-context',
  ready: `kubectl wait --for=condition=Ready nodes --all --timeout=120s
kubectl rollout status deployment/coredns -n kube-system --timeout=120s`,
  app: `kubectl create deployment web --image=${image} --replicas=2 -- /agnhost netexec --http-port=8080
kubectl run client --image=${image} -- pause
kubectl rollout status deployment/web --timeout=180s
kubectl wait --for=condition=Ready pod/client --timeout=180s`,
  clusterIp: 'kubectl expose deployment web --name=web-inside --port=80 --target-port=8080',
  nodePort: `kubectl apply -f - <<EOF
apiVersion: v1
kind: Service
metadata:
  name: web-nodeport
spec:
  type: NodePort
  selector:
    app: web
  ports:
  - port: 80
    targetPort: 8080
    nodePort: 30080
EOF`,
  loadBalancer: 'kubectl expose deployment web --name=web-public --type=LoadBalancer --port=80 --target-port=8080',
  externalName: 'kubectl create service externalname partner --external-name=example.com',
  list: 'kubectl get service',
  inside: `kubectl exec client -- curl -sS -w '\\n' --max-time 5 http://web-inside/hostname`,
  outside: `CLUSTER_IP=$(kubectl get service web-inside -o jsonpath='{.spec.clusterIP}')
curl -sS --max-time 5 "http://$CLUSTER_IP/hostname"`,
  where: 'kubectl get pods -l app=web -o wide',
  nodePortLocal: `curl -sS -w '\\n' --max-time 5 http://localhost:30080/hostname`,
  nodePortNodes: `for IP in $(kubectl get nodes -o jsonpath='{.items[*].status.addresses[?(@.type=="InternalIP")].address}'); do
  echo "$IP -> $(curl -s --max-time 5 "http://$IP:30080/hostname")"
done`,
  nodePortInside: `kubectl exec client -- curl -sS -w '\\n' --max-time 5 http://web-nodeport/hostname`,
  alias: 'kubectl exec client -- dig +search +noall +answer partner',
  cleanup: 'kind delete cluster --name k8s-network-test',
  goBack: 'kubectl config use-context OLD_CONTEXT',
};
