import { whoami } from './entrance';
import { agnhost, start } from './observe';

const look = `kubectl get pods -l app=web -o wide
kubectl get endpointslices -l kubernetes.io/service-name=web`;

/** The commands of lesson 3. They were tested together, in this order, on a kind cluster. */
export const commands = {
  ...start,
  deployment: `kubectl create deployment web --image=${whoami} --replicas=3
kubectl rollout status deployment/web --timeout=180s`,
  service: `kubectl expose deployment web --port=80
kubectl get service web`,
  lists: look,
  client: `kubectl run client --image=${agnhost} -- pause
kubectl wait --for=condition=Ready pod/client --timeout=180s`,
  request: 'kubectl exec client -- curl -sS --max-time 5 http://web',
  remove: 'kubectl delete pod POD_NAME',
  again: `kubectl rollout status deployment/web --timeout=180s
${look}
kubectl get service web`,
  requestAgain: 'kubectl exec client -- curl -sS --max-time 5 http://web',
};
