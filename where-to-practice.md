# Where to Practice

EX280 is done on a live cluster, so you need one where you are **cluster-admin**: identity providers, SCCs, quotas, operators and node labels all need it. This page covers setting up Red Hat OpenShift Local (CRC), which is enough for all three [practice exams](#exams), and then other places to practise, both free and paid.

Prices are rough estimates in US dollars, checked in December 2026. Cloud costs depend on region, instance sizes and how long you leave the cluster running, so check the provider's pricing calculator before you start anything.

## Quick comparison

| Option | Cost | cluster-admin | Nodes | Good for |
|--------|------|:-------------:|-------|----------|
| Red Hat OpenShift Local (CRC), below | Free | Yes | 1 | All three practice exams; daily practice on a laptop |
| [Developer Sandbox](https://developers.redhat.com/developer-sandbox) | Free | **No** | Shared | Deployments, routes, probes, storage, ConfigMaps and secrets |
| [Red Hat interactive labs](https://developers.redhat.com/learn) | Free | Sometimes | Varies | Short guided exercises in the browser |
| [OKD](https://okd.io/) or a 60-day [OpenShift trial](https://console.redhat.com/openshift/create) on your own hardware | Free software; hardware ~$300–$1,500 once | Yes | 1–3+ | A real multi-node cluster: drains, node labels, RWX storage |
| Rented dedicated server (e.g. Hetzner) running CRC or SNO | ~$45–$90 a month | Yes | 1 (or nested VMs) | CRC-sized practice without a big laptop |
| Self-managed OpenShift on AWS / Azure / GCP (60-day trial subscription) | ~$1.50–$2.50 an hour of cloud costs | Yes | 6 by default | The full installer experience; tear down after each session |
| [ROSA](https://aws.amazon.com/rosa/pricing/) (OpenShift on AWS, hosted control plane) | ~$1–$1.50 an hour | Partial | 2+ workers | Managed cluster; some admin tasks are restricted |
| [Azure Red Hat OpenShift (ARO)](https://azure.microsoft.com/en-us/pricing/details/openshift/) | ~$2–$3 an hour (~$1,500–$2,200 a month) | Yes (`kubeadmin`) | 3 control plane + 3 workers | Managed full cluster; expensive to leave running |
| [Red Hat Learning Subscription](https://www.redhat.com/en/services/training/learning-subscription) DO280 labs | Course ~$3,000–$6,000; Standard subscription ~$7,000–$8,000 a year | Yes | Multi-node | The official lab environment, closest to the real exam |
| Pluralsight / Udemy labs | Pluralsight ~$30–$45 a month; Udemy ~$15–$20 on sale | Varies | Varies | Guided labs; most still ask you to bring OpenShift Local |

## Red Hat OpenShift Local (CRC)

[OpenShift Local](https://developers.redhat.com/products/openshift-local/overview) (formerly CodeReady Containers, CRC) runs a full single-node OpenShift cluster in a VM on your laptop, with `kubeadmin` as cluster-admin. It's free with a Red Hat developer account. All three practice exams on this site work on a fresh CRC cluster.

**What you need:** 4+ physical CPU cores (6 is better), **16 GiB+ of free RAM** once monitoring is on (so a 32 GiB machine is comfortable), and about 35 GiB of disk. Linux, macOS and Windows are all supported. Download the `crc` binary and your **pull secret** from [console.redhat.com/openshift/create/local](https://console.redhat.com/openshift/create/local).

**Set up:**

```bash
crc config set preset openshift                 # the default; microshift won't work (no OAuth/users)
crc config set memory 16384                     # MiB; Red Hat recommends 14 GiB+ with monitoring
crc config set cpus 6
crc config set enable-cluster-monitoring true   # off by default, see below
crc setup                                       # once per machine
crc start                                       # asks for the pull secret the first time
crc console --credentials                       # kubeadmin and developer passwords
eval $(crc oc-env)                              # puts CRC's oc on your PATH
oc login -u kubeadmin https://api.crc.testing:6443
```

**Things to know when doing the practice exams on CRC:**

- **Monitoring is off by default.** Without it the autoscaling tasks (Exam 1 Task 8, Exam 2 Task 11) show `<unknown>` targets forever, and `oc adm top nodes` (Exam 3) fails. Enable it as above, *before* `crc start`. Once on, it can only be turned off by `crc delete` and starting a new cluster.
- **Exam 1 deletes `kubeadmin`.** Easy to recover from on CRC: `export KUBECONFIG=~/.crc/machines/crc/kubeconfig` gives you `system:admin`, or `crc delete && crc start` gives you a fresh cluster.
- **One node.** It carries the master *and* worker roles, so Exam 3's "label a worker node" fix works. With a ReadWriteOnce volume every replica lands on that node, which is fine.
- **What you can't practise:** draining or cordoning a node while workloads move elsewhere, and ReadWriteMany storage across nodes. None of the three practice exams need them; the real exam might.
- **Storage:** the default storage class is `crc-csi-hostpath-provisioner`. Exam 3's setup points a claim at a `fast-ssd` class on purpose: it's meant to be missing.
- **Operators:** OperatorHub works, using the pull secret you gave `crc setup`.
- **Start clean.** `crc stop` keeps your work; `crc delete && crc start` (about 10–20 minutes) gives you a fresh cluster for the next exam.
- **Certificates:** if a cluster has been stopped for weeks, the first `crc start` renews internal certificates and takes longer. Let it finish.

## Free options

**[Developer Sandbox for Red Hat OpenShift](https://developers.redhat.com/developer-sandbox)**: a free project on a shared Red Hat cluster for 30 days (you can sign up again afterwards). You are **not** cluster-admin, so identity providers, SCCs, quotas, project templates, operators and node tasks are out. Fine for practising deployments, services and routes, probes, ConfigMaps, secrets and PVCs from a browser with no install.

**[Red Hat interactive labs](https://developers.redhat.com/learn)**: short, guided OpenShift exercises that start a temporary cluster in your browser. Good for learning a feature; time-limited and not exam-style.

**OKD on your own hardware**: [OKD](https://okd.io/) is the free community version of OpenShift, close enough for EX280 practice (the console and `oc` are the same; OperatorHub catalogs differ). Install it as a single-node cluster or a 3-node compact cluster on spare PCs or VMs.

**OpenShift 60-day trial on your own hardware**: the [Assisted Installer](https://console.redhat.com/openshift/assisted-installer/clusters/~new) in the Red Hat Hybrid Cloud Console builds a bootable ISO for a single-node OpenShift (SNO) or a compact 3-node cluster, with a free 60-day evaluation. A single node needs 8 vCPU, 16 GiB RAM and 120 GiB disk; a 3-node cluster needs that on each node. After 60 days the cluster keeps running but you lose support and updates; reinstall for a fresh trial.

**Free GitHub mock exams** (they bring the tasks, you bring OpenShift Local): see "Free practice exams on the Internet" on the [Practice exams](#exams) page.

## Paid options

**A home lab** (one-off ~$300–$1,500). Used small-form-factor PCs or a single server with 64 GiB+ RAM run a 3-node compact cluster as VMs (KVM/libvirt, Proxmox), so you can practise draining nodes, node selectors across several nodes and RWX storage (e.g. with the NFS CSI driver). Software is free (OKD, or the 60-day trial above). Running cost is mainly electricity.

**A rented dedicated server** (~$45–$90 a month). A bare-metal server with 64 GiB RAM from a provider such as Hetzner runs CRC (Linux) or a single-node OpenShift comfortably, and is reachable from any laptop. Cheaper than cloud VMs if you practise most days; billed monthly, sometimes with a setup fee.

**Self-managed OpenShift on a public cloud** (~$1.50–$2.50 an hour). `openshift-install create cluster` on AWS, Azure or GCP with the 60-day trial subscription builds 3 control-plane and 3 worker VMs, plus load balancers, NAT gateways and storage; about 45 minutes to install. Roughly $35–$60 a day if left running, so run `openshift-install destroy cluster` at the end of every session. Cloud free tiers don't cover these instance sizes.

**[Red Hat OpenShift Service on AWS (ROSA)](https://aws.amazon.com/rosa/pricing/)** (~$1–$1.50 an hour for a minimal cluster). With hosted control planes you pay a $0.25 an hour cluster fee, $0.171 an hour per 4 worker vCPUs, and the EC2 cost of at least two workers (two `m5.xlarge` are about $0.38 an hour), plus networking. Red Hat runs the control plane, so a few admin tasks (control-plane nodes, some cluster-wide settings) aren't available to you.

**[Azure Red Hat OpenShift (ARO)](https://azure.microsoft.com/en-us/pricing/details/openshift/)** (~$2–$3 an hour). Always 3 control-plane VMs and at least 3 workers, plus $0.171 an hour per 4 worker vCPUs. You get `kubeadmin`. Around $1,500–$2,200 a month if left running, so create it for a weekend and delete it.

**[Red Hat Learning Subscription](https://www.redhat.com/en/services/training/learning-subscription) / DO280** (course about $3,000–$6,000; Standard subscription about $7,000–$8,000 a year). The official DO280 course includes a cloud lab environment that matches the exam, and some subscription tiers include exam attempts. Red Hat doesn't list prices publicly; get a quote from Red Hat or a training partner. The EX280 exam on its own is about $500.

**Online course labs**: [Pluralsight](https://www.pluralsight.com/paths/red-hat-certified-specialist-in-openshift-administration-ex280) (~$30–$45 a month) has an "EX280 Practice Exam" hands-on lab; Udemy courses (~$15–$20 on sale, list price higher) have labs and practice tasks. Most expect you to run OpenShift Local yourself. See "Practice exams and courses for sale" on the [Practice exams](#exams) page.

## Which to choose

- **Have a machine with 32 GiB RAM?** Use OpenShift Local. It's free, covers all three practice exams, and you can reset it in minutes.
- **Only a 16 GiB laptop?** Use the Developer Sandbox for app tasks, and rent a dedicated server (or a cloud VM for a few hours) for CRC when you do the full practice exams.
- **Want multi-node practice** (drains, RWX storage)? A home lab or a short-lived cloud cluster, deleted after each session.
- **Your employer pays?** The DO280 labs in the Red Hat Learning Subscription are the closest thing to the real exam.

Whatever you use, **set a billing alert** on any cloud account and delete the cluster when you finish a session.
