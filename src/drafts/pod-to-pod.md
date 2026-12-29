# Draft: Pod to Pod

Notes for the future "Pod to Pod" lesson. This file is outside `src/pages`, so Astro does not publish it.

## How do they communicate?

**Container to container, same Pod**

[They share one IP address and talk over `localhost`](https://kubernetes.io/docs/concepts/workloads/pods/#pod-networking). Each container uses a different port.

**Pod to Pod, same node**

A node is one machine in the cluster. The Pods are on the same machine, but [each Pod has its own IP](https://kubernetes.io/docs/concepts/services-networking/#the-kubernetes-network-model). Often, a virtual bridge connects them. It works like a network switch inside the node.

**Pod to Pod, different nodes**

The machines are different, and the IPs are different. [A network plugin, called a CNI plugin, makes this work](https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/). [Some plugins wrap each packet inside another one (an overlay). Others route it without wrapping](https://kubernetes.io/docs/concepts/cluster-administration/addons/#networking-and-network-policy).

**Node to node**

The machines use their own IPs on the normal network below Kubernetes. In the cloud, this is often a private network called a VPC.

## To do before publishing

- Find an official source for the virtual bridge and for the node to node network.
