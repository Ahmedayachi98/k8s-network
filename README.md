# Kubernetes Networking Deep Dive

**Follow the packet.** 12 visual lessons, from your first Pod to Gateway API, Cilium and eBPF. Start from zero, and go deeper one step at a time.

The course is free, with drawings that move and commands that you can try.

**Start here: https://ahmedayachi98.github.io/k8s-network/**

[![The home page: a small Kubernetes cluster, drawn as a metro map](docs/screenshot.png)](https://ahmedayachi98.github.io/k8s-network/)

The texts are short and in simple English. Each fact links to the official docs. You need no account, and you can read everything without a cluster.

## The lessons

### Part 1: Inside the cluster

1. [How Pods Communicate](https://ahmedayachi98.github.io/k8s-network/lessons/how-pods-communicate/): every Pod has its own IP and can reach Pods on other nodes.
2. [CNI: How a Pod Gets Its Network](https://ahmedayachi98.github.io/k8s-network/lessons/cni/): a CNI plugin connects each new Pod to the network.

### Part 2: Find your app

3. [What Is a Service?](https://ahmedayachi98.github.io/k8s-network/lessons/service/): one stable address in front of Pods that come and go.
4. [DNS: From Name to Address](https://ahmedayachi98.github.io/k8s-network/lessons/dns/): Pods ask for a name, and DNS gives them an address.
5. [Service Types: Who Can Reach Your App?](https://ahmedayachi98.github.io/k8s-network/lessons/service-types/): the type decides if clients can connect from inside or outside.

### Part 3: Enter the cluster

6. [Ingress: The Web Entrance](https://ahmedayachi98.github.io/k8s-network/lessons/ingress/): one entrance sends web requests to the right Service.
7. [Gateway API: The New Entrance](https://ahmedayachi98.github.io/k8s-network/lessons/gateway-api/): a newer way to bring traffic in, with Gateways and routes.
8. [Gateway API in Practice: TLS, Filters and Canary](https://ahmedayachi98.github.io/k8s-network/lessons/gateway-api-in-practice/): use HTTPS, change requests, and test a new version with a little traffic.

### Part 4: Secure and observe

9. [NetworkPolicy: Who Can Talk to Whom?](https://ahmedayachi98.github.io/k8s-network/lessons/network-policy/): rules choose which connections to and from a Pod are allowed.
10. [Cilium and eBPF: Networking in the Kernel](https://ahmedayachi98.github.io/k8s-network/lessons/cilium-ebpf/): Cilium uses eBPF to handle packets inside the Linux kernel.
11. [Hubble: See Your Traffic](https://ahmedayachi98.github.io/k8s-network/lessons/hubble/): see which Pods talk to each other, and which packets are dropped.
12. [Troubleshooting: Where Did My Packet Stop?](https://ahmedayachi98.github.io/k8s-network/lessons/troubleshooting/): check the path step by step until you find the problem.

Each lesson ends with a “Try it yourself” on a local practice cluster with [kind](https://kind.sigs.k8s.io/).

## Run the site on your computer

You need Git and [Node.js](https://nodejs.org/) 22.23.4 or newer.

```sh
git clone https://github.com/Ahmedayachi98/k8s-network.git
cd k8s-network
npm ci
npm run dev
```

Then open http://localhost:4321/k8s-network/.

| Command | What it does |
|---|---|
| `npm run dev` | Shows the site and updates it while you edit |
| `npm run check` | Checks the types |
| `npm run build` | Checks the types and builds the site into `dist/` |
| `npm run preview` | Shows the built site |

The site uses [Astro](https://astro.build/). The lessons are in `src/pages/lessons`, their commands in `src/data`, and the drawings in `src/components`.

## Report a mistake

Did you find a mistake, or is a sentence hard to understand? [Open an issue](https://github.com/Ahmedayachi98/k8s-network/issues/new). Please write:

- the lesson and the step
- what is wrong, or what you expected
- for a command: the output, and your versions of kind and Kubernetes

Before you send it, remove private names and addresses from the output.

## Licences

- Code: [MIT](LICENSE)
- Lesson texts and drawings: [CC BY 4.0](LICENSE-LESSONS), © 2026 Ahmedayachi98
- Kubernetes icons in `public/icons/kubernetes`: [Apache-2.0](public/icons/kubernetes/LICENSE), from the [Kubernetes community](https://github.com/kubernetes/community/tree/master/icons)
- Fonts Lexend and Martian Mono: [OFL 1.1](https://openfontlicense.org/)
