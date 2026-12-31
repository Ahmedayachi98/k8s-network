import { askDb, start } from './observe';

const n = '-n broken';
const file = 'https://ahmedayachi98.github.io/k8s-network/practice/broken-app.yaml';

/** The commands of lesson 12. They were tested together, in this order, on a kind cluster. */
export const commands = {
  ...start,
  apply: `kubectl apply -f ${file}\nkubectl wait --for=condition=Ready pod --all ${n} --timeout=300s`,
  symptom: askDb('web', 'broken'),
  look1: `kubectl get endpointslices ${n}\nkubectl get service db ${n} -o wide\nkubectl get pods ${n} --show-labels`,
  fix1: `kubectl set selector service db app=db ${n}`,
  again1: askDb('web', 'broken'),
  look2: `kubectl describe networkpolicy ${n}`,
  fix2: `kubectl patch networkpolicy db-entry ${n} --type=json -p='[
  {"op": "replace", "path": "/spec/ingress/0/from/0/podSelector/matchLabels/app", "value": "web"}
]'`,
  again2: askDb('web', 'broken'),
  look3: `kubectl get endpointslices ${n}\nkubectl get pod db ${n} -o jsonpath='{.spec.containers[0].ports}{"\\n"}'`,
  fix3: `kubectl patch service db ${n} --type=json -p='[
  {"op": "replace", "path": "/spec/ports/0/targetPort", "value": 8080}
]'`,
  again3: askDb('web', 'broken'),
};
