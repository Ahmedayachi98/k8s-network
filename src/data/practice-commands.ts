import { app, apply, cluster, gateway, request, waitForApps } from './entrance';

const count = `for i in $(seq 100); do ${request('/', undefined, '-s')} | grep Name; done | sort | uniq -c`;
const weights = (v1: number, v2: number) => `kubectl patch httproute shop --type=json -p='[
  {"op": "replace", "path": "/spec/rules/0/backendRefs/0/weight", "value": ${v1}},
  {"op": "replace", "path": "/spec/rules/0/backendRefs/1/weight", "value": ${v2}}
]'`;

/** The commands of lesson 8. They were tested together, in this order, on a kind cluster. */
export const commands = {
  ...cluster,
  apps: `${app('web-v1')}\n${app('web-v2')}\n${waitForApps}`,
  api: `kubectl create namespace backend\n${app('api', 'backend')}\n${waitForApps} -n backend`,
  install: `${gateway.crds}\n${gateway.rbac}`,
  controller: gateway.controller,
  entrance: apply(`${gateway.gatewayClass}\n---${gateway.gateway}`),
  route: apply(`
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: shop
spec:
  parentRefs:
  - name: shop
  hostnames:
  - shop.example.com
  rules:
  - matches:
    - path:
        type: PathPrefix
        value: /
    backendRefs:
    - name: web-v1
      port: 80
      weight: 90
    - name: web-v2
      port: 80
      weight: 10
  - matches:
    - path:
        type: PathPrefix
        value: /coffee
    filters:
    - type: URLRewrite
      urlRewrite:
        path:
          type: ReplacePrefixMatch
          replacePrefixMatch: /tea
    backendRefs:
    - name: web-v1
      port: 80
  - matches:
    - path:
        type: PathPrefix
        value: /api
    backendRefs:
    - name: api
      namespace: backend
      port: 80`),
  count,
  half: weights(50, 50),
  countAgain: count,
  rewrite: request('/coffee'),
  closed: `${request('/api', undefined, "-sS -o /dev/null -w '%{http_code}\\n'")}
kubectl get httproute shop -o jsonpath='{.status.parents[0].conditions[?(@.type=="ResolvedRefs")].reason}{"\\n"}'`,
  grant: apply(`
apiVersion: gateway.networking.k8s.io/v1
kind: ReferenceGrant
metadata:
  name: allow-shop-route
  namespace: backend
spec:
  from:
  - group: gateway.networking.k8s.io
    kind: HTTPRoute
    namespace: default
  to:
  - group: ""
    kind: Service
    name: api`),
  opened: request('/api'),
};
