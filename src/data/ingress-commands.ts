import { app, apply, cluster, request, traefik, waitForApps, waitForTraefik } from './entrance';

export const ingress = `
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
spec:
  ingressClassName: traefik
  rules:
  - host: shop.example.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web
            port:
              number: 80
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: api
            port:
              number: 80
  - host: api.example.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: api
            port:
              number: 80`;

/** What the controller may read. */
const access = `
apiVersion: networking.k8s.io/v1
kind: IngressClass
metadata:
  name: traefik
spec:
  controller: traefik.io/ingress-controller
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: traefik-controller
rules:
- apiGroups: [""]
  resources: [services, secrets, nodes]
  verbs: [get, list, watch]
- apiGroups: [discovery.k8s.io]
  resources: [endpointslices]
  verbs: [list, watch]
- apiGroups: [networking.k8s.io]
  resources: [ingresses, ingressclasses]
  verbs: [get, list, watch]
- apiGroups: [networking.k8s.io]
  resources: [ingresses/status]
  verbs: [update]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: traefik-controller
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: traefik-controller
subjects:
- kind: ServiceAccount
  name: traefik-controller
  namespace: default`;

/** The commands of lesson 6. They were tested together, in this order, on a kind cluster. */
export const commands = {
  ...cluster,
  apps: `${app('web')}\n${app('api')}\n${waitForApps}`,
  rules: apply(ingress),
  without: `kubectl get ingress shop\n${request('/')}`,
  controller: `${apply(`${access}\n---${traefik('kubernetesingress')}`)}\n${waitForTraefik}`,
  web: request('/'),
  api: request('/api'),
  host: request('/', 'api.example.com'),
  unknown: request('/', 'other.example.com'),
};
