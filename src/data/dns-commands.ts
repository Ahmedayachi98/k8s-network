/** The commands of lesson 4. They were tested together, in this order, on a kind cluster. */
const image = 'registry.k8s.io/e2e-test-images/agnhost:2.68.0';

export const commands = {
  before: 'kubectl config current-context',
  create: 'kind create cluster --name k8s-network-test',
  context: 'kubectl config current-context',
  ready: `kubectl wait --for=condition=Ready nodes --all --timeout=120s
kubectl rollout status deployment/coredns -n kube-system --timeout=120s`,
  dns: 'kubectl get service,pods -n kube-system -l k8s-app=kube-dns -o wide',
  namespaces: `kubectl create namespace shop
kubectl create namespace blog`,
  pods: `kubectl run db -n shop --image=${image} --port=8080 --expose -- netexec --http-port=8080
kubectl run web -n shop --image=${image} -- pause
kubectl run web -n blog --image=${image} -- pause
kubectl wait --for=condition=Ready pod --all -n shop --timeout=180s
kubectl wait --for=condition=Ready pod --all -n blog --timeout=180s`,
  resolv: 'kubectl exec -n shop web -- cat /etc/resolv.conf',
  lookup: `kubectl exec -n shop web -- dig +search +short db
kubectl exec -n shop web -- dig +short db.shop.svc.cluster.local
kubectl get service db -n shop`,
  request: `kubectl exec -n shop web -- curl -sS -w '\\n' http://db:8080/hostname`,
  short: `kubectl exec -n blog web -- curl -sS -w '\\n' http://db:8080/hostname`,
  longer: `kubectl exec -n blog web -- curl -sS -w '\\n' http://db.shop:8080/hostname`,
  cleanup: 'kind delete cluster --name k8s-network-test',
  goBack: 'kubectl config use-context OLD_CONTEXT',
};
