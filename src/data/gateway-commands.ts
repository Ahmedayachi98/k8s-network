import { app, apply, cluster, gateway, request, waitForApps } from './entrance';

export const route = `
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
    - name: web
      port: 80
  - matches:
    - path:
        type: PathPrefix
        value: /api
    backendRefs:
    - name: api
      port: 80`;

/** The commands of lesson 7. They were tested together, in this order, on a kind cluster. */
export const commands = {
  ...cluster,
  apps: `${app('web')}\n${app('api')}\n${waitForApps}`,
  crds: gateway.crds,
  rbac: gateway.rbac,
  controller: gateway.controller,
  gatewayClass: apply(gateway.gatewayClass),
  gateway: apply(gateway.gateway),
  look: 'kubectl get gatewayclass,gateway',
  early: request('/'),
  route: apply(route),
  status: `kubectl get httproute shop -o jsonpath='{range .status.parents[0].conditions[*]}{.type}={.status}{"\\n"}{end}'`,
  web: request('/'),
  api: request('/api'),
};
