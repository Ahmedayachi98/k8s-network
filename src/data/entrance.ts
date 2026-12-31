/** Shared by the commands of lessons 6, 7 and 8, so the three lessons use the same example and the same versions. */
export const versions = { kind: 'v0.33.0', kubernetes: 'v1.37.0', traefik: 'v3.8.3', gatewayApi: 'v1.7.0', whoami: 'v1.12.0', date: '30 December 2026' };

/** Traefik's own guide to install it for real use. */
export const installGuide = 'https://doc.traefik.io/traefik/v3.8/setup/kubernetes/';

export const whoami = `traefik/whoami:${versions.whoami}`;
export const apply = (yaml: string) => `kubectl apply -f - <<EOF\n${yaml.trim()}\nEOF`;

/** The start and the end of each "Try it". */
export const cluster = {
  before: 'kubectl config current-context',
  create: `kind create cluster --name k8s-network-test --config=- <<EOF
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
- role: control-plane
  extraPortMappings:
  - containerPort: 30080
    hostPort: 8080
    listenAddress: "127.0.0.1"
EOF`,
  context: 'kubectl config current-context',
  ready: `kubectl wait --for=condition=Ready nodes --all --timeout=120s
kubectl rollout status deployment/coredns -n kube-system --timeout=120s`,
  cleanup: 'kind delete cluster --name k8s-network-test',
  goBack: 'kubectl config use-context OLD_CONTEXT',
};

/** One small app with its Service. The app answers with its name and with the request that it received. */
export const app = (name: string, namespace = '') => {
  const n = namespace && ` -n ${namespace}`;
  return `kubectl create deployment ${name}${n} --image=${whoami} -- /whoami --name=${name}
kubectl expose deployment ${name}${n} --port=80`;
};
export const waitForApps = 'kubectl wait --for=condition=Available deployment --all --timeout=180s';

/** Traefik and its Service. Port 30080 is the port that kind opens on the computer. */
export const traefik = (provider: 'kubernetesingress' | 'kubernetesgateway') => `
apiVersion: v1
kind: ServiceAccount
metadata:
  name: traefik-controller
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: traefik
spec:
  selector:
    matchLabels:
      app: traefik
  template:
    metadata:
      labels:
        app: traefik
    spec:
      serviceAccountName: traefik-controller
      containers:
      - name: traefik
        image: traefik:${versions.traefik}
        args:
        - --entrypoints.web.address=:80
        - --providers.${provider}
---
apiVersion: v1
kind: Service
metadata:
  name: traefik
spec:
  type: NodePort
  selector:
    app: traefik
  ports:
  - port: 80
    nodePort: 30080`;
export const waitForTraefik = 'kubectl rollout status deployment/traefik --timeout=180s';

/** Gateway API and Traefik as its controller, for lessons 7 and 8. */
export const gateway = {
  crds: `kubectl apply --server-side -f https://github.com/kubernetes-sigs/gateway-api/releases/download/${versions.gatewayApi}/standard-install.yaml`,
  rbac: `kubectl apply -f https://raw.githubusercontent.com/traefik/traefik/${versions.traefik}/docs/content/reference/dynamic-configuration/kubernetes-gateway-rbac.yml`,
  controller: `${apply(traefik('kubernetesgateway'))}\n${waitForTraefik}`,
  gatewayClass: `
apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata:
  name: traefik
spec:
  controllerName: traefik.io/gateway-controller`,
  gateway: `
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: shop
spec:
  gatewayClassName: traefik
  listeners:
  - name: http
    protocol: HTTP
    port: 80`,
};

/** A request to the entrance. "--resolve" gives curl the address of the name, so nobody edits /etc/hosts. */
export const request = (path: string, host = 'shop.example.com', flags = '-sS') =>
  `curl ${flags} --resolve ${host}:8080:127.0.0.1 http://${host}:8080${path}`;
