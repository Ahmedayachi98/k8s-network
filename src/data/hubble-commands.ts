import { apply } from './entrance';
import { allowWeb, askDb, cilium, pods, start, withoutCni } from './observe';

const hubble = (flags: string) => `kubectl exec -n kube-system ds/cilium -c cilium-agent -- hubble observe ${flags}`;

/** The commands of lesson 11. They were tested together, in this order, on a kind cluster. */
export const commands = {
  ...start,
  create: withoutCni(['control-plane']),
  install: `cilium install --version ${cilium.version}
cilium status --wait`,
  enable: `cilium hubble enable --ui
cilium status --wait`,
  pods,
  rule: apply(allowWeb),
  traffic: `${askDb('web')}\n${askDb('test')}`,
  flows: hubble('--to-pod default/db --port 8080 --last 20'),
  dropped: hubble('--verdict DROPPED --to-pod default/db --last 5'),
  ui: 'kubectl port-forward -n kube-system --address 127.0.0.1 service/hubble-ui 12000:80',
};
